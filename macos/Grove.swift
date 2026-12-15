import AppKit
import WebKit

// Capture the drag handle synchronously before WebKit turns the event into a message.
@MainActor
final class PetPanel: NSPanel {
    override func sendEvent(_ event: NSEvent) {
        if event.type == .leftMouseDown, frame.width < 340 {
            let p = event.locationInWindow
            if NSRect(x: frame.width/2 - 106, y: 3, width: 36, height: 32).contains(p) {
                performDrag(with: event)
                return
            }
        }
        super.sendEvent(event)
    }
}

// One local web view stays alive as we move between the desk and the field guide.
@MainActor
final class Grove: NSObject, NSApplicationDelegate, WKScriptMessageHandler,
                   WKNavigationDelegate, NSWindowDelegate {
    private var panel: NSPanel!
    private var web: WKWebView!
    private let small = NSSize(width: 308, height: 279)
    private var origin = NSPoint.zero
    private var inMini = true
    private let allowed = ["mp.weixin.qq.com", "ask.ifas.ufl.edu", "plants.ces.ncsu.edu", "www.si.edu",
                           "woodyplantstutorial.nres.illinois.edu", "powo.science.kew.org"]
    private let smoke = CommandLine.arguments.contains("--smoke-test")

    func applicationDidFinishLaunching(_ n: Notification) {
        guard let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "docs"),
              let frame = NSScreen.main?.visibleFrame else { exit(2) }
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "grove")
        let initial = NSPoint(x: frame.maxX-small.width-36, y: frame.minY+32)
        origin = initial
        panel = PetPanel(contentRect: NSRect(origin:initial, size:small),
                        styleMask: [.titled, .closable, .fullSizeContentView],
                        backing: .buffered, defer: false)
        panel.isReleasedWhenClosed = false
        panel.delegate = self
        panel.title = "草木之间"
        panel.titleVisibility = .hidden
        panel.titlebarAppearsTransparent = true
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hidesOnDeactivate = false
        panel.isMovableByWindowBackground = false
        panel.hasShadow = false
        panel.isFloatingPanel = true
        panel.level = .floating
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        for b in [NSWindow.ButtonType.closeButton,.miniaturizeButton,.zoomButton] {
            panel.standardWindowButton(b)?.isHidden = true
        }
        web = WKWebView(frame: NSRect(origin:.zero, size:small), configuration:config)
        web.setValue(false, forKey:"drawsBackground")
        web.underPageBackgroundColor = .clear
        web.navigationDelegate = self
        web.autoresizingMask = [.width,.height]
        panel.contentView = web
        setMenu()
        web.loadFileURL(index, allowingReadAccessTo:index.deletingLastPathComponent())
        if smoke {
            DispatchQueue.main.asyncAfter(deadline:.now()+16) { exit(3) }
        } else {
            panel.orderFrontRegardless()
        }
    }

    private func setMenu() {
        let root = NSMenu()
        let app = NSMenuItem()
        let sub = NSMenu()
        sub.addItem(withTitle:"退出草木之间", action:#selector(NSApplication.terminate(_:)), keyEquivalent:"q")
        app.submenu = sub
        root.addItem(app)
        let edit = NSMenuItem()
        let items = NSMenu(title:"编辑")
        for (title, selector, key) in [("撤销","undo:","z"),("剪切","cut:","x"),("复制","copy:","c"),("粘贴","paste:","v"),("全选","selectAll:","a")] {
            items.addItem(withTitle:title,action:NSSelectorFromString(selector),keyEquivalent:key)
        }
        edit.submenu = items
        root.addItem(edit)
        NSApp.mainMenu = root
    }

    private func resize(mini: Bool) {
        guard let frame=(panel.screen ?? NSScreen.main)?.visibleFrame else { return }
        if inMini { origin=panel.frame.origin }
        inMini=mini
        let size=mini ? small : NSSize(width:min(frame.width-24,1100), height:min(frame.height-24,800))
        let aim=mini ? origin : NSPoint(x:frame.midX-size.width/2,y:frame.midY-size.height/2)
        let x=max(frame.minX,min(frame.maxX-size.width,aim.x))
        let y=max(frame.minY,min(frame.maxY-size.height,aim.y))
        panel.level=mini ? .floating : .normal
        panel.hasShadow = !mini
        panel.setFrame(NSRect(x:x,y:y,width:size.width,height:size.height), display:true)
        if !mini {
            NSApp.activate(ignoringOtherApps:true)
            panel.makeKeyAndOrderFront(nil)
            panel.makeFirstResponder(web)
        }
    }

    func windowWillClose(_ notification: Notification) { NSApp.terminate(nil) }

    func userContentController(_ controller: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, m.frameInfo.request.url?.isFileURL == true,
              let action = m.body as? String else { return }
        switch action {
        case "ready":
            if smoke { print("OK: bundled companion ready"); exit(0) }
        case "drag":
            if let e=NSApp.currentEvent, e.type == .leftMouseDown || e.type == .leftMouseDragged {
                panel.performDrag(with:e)
            }
        case "expand": resize(mini:false)
        case "mini": resize(mini:true)
        case "quit": NSApp.terminate(nil)
        default: break
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url=action.request.url else { decisionHandler(.cancel); return }
        if url.isFileURL && action.navigationType == .other {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
            if action.navigationType == .linkActivated, url.scheme == "https",
               let host=url.host, allowed.contains(host) {
                NSWorkspace.shared.open(url)
            }
        }
    }
}

@main
struct Entry {
    @MainActor static func main() {
        let app=NSApplication.shared
        let delegate=Grove()
        app.setActivationPolicy(.accessory)
        app.delegate=delegate
        withExtendedLifetime(delegate) { app.run() }
    }
}
