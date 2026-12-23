import StoreKit

final class CastawayBridgeController: CAPBridgeViewController {
    private static let connected = false
    override func capacitorDidLoad() {
        guard Self.connected else { return }
        bridge?.registerPluginInstance(CastawayStore())
    }
}

@objc(CastawayStore)
final class CastawayStore: CAPPlugin, CAPBridgedPlugin {
    let identifier = "CastawayStore"
    let jsName = "CastawayStore"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "catalog", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise)
    ]
    private let ids = [
        "ch.castaway.brokenbell.quick7", "ch.castaway.brokenbell.hands7",
        "ch.castaway.brokenbell.nets7", "ch.castaway.brokenbell.set7"
    ]
    private var observer: Task<Void, Never>?
    private var checkingOut = false

    // StoreKit is our durable journal. Signal JS to re-read unfinished purchases
    // on delayed approval, and leave all completion decisions to the server.
    override func load() {
        observer = Task { @MainActor [weak self] in
            for await result in StoreKit.Transaction.updates {
                if Task.isCancelled { return }
                guard case .verified(let item) = result,
                      self?.ids.contains(item.productID) == true else { continue }
                self?.notifyListeners("changed", data: [:])
            }
        }
    }

    deinit { observer?.cancel() }

    @objc func catalog(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                let items = try await Product.products(for: self.ids)
                call.resolve(["items": items.filter { $0.type == .consumable }.map {
                    ["sku": $0.id, "price": $0.displayPrice, "title": $0.displayName]
                }])
            } catch { call.reject("App Store prices are unavailable.") }
        }
    }

    private func receipt(_ proof: VerificationResult<StoreKit.Transaction>, _ account: UUID) -> [String:String]? {
        guard case .verified(let item) = proof, item.productType == .consumable,
              ids.contains(item.productID), item.revocationDate == nil, item.purchasedQuantity == 1,
              item.appAccountToken == account else { return nil }
        return ["platform": "ios", "sku": item.productID,
                "transactionId": String(item.id), "token": proof.jwsRepresentation]
    }

    @objc func buy(_ call: CAPPluginCall) {
        guard let sku = call.getString("sku"), ids.contains(sku),
              let account = UUID(uuidString: call.getString("account") ?? "") else {
            call.reject("Invalid product or game account."); return
        }
        Task { @MainActor in
            guard !self.checkingOut else { call.reject("A purchase is already open."); return }
            self.checkingOut = true
            defer { self.checkingOut = false }
            do {
                let products = try await Product.products(for: [sku])
                guard let product = products.first, product.id == sku, product.type == .consumable,
                      product.displayPrice == call.getString("price") else {
                    call.reject("Product unavailable or price changed. Refresh the store."); return
                }
                switch try await product.purchase(options: [.appAccountToken(account)]) {
                case .success(let proof):
                    guard let value = self.receipt(proof, account) else {
                        call.reject("Could not verify this App Store transaction."); return
                    }
                    call.resolve(["status": "paid", "receipt": value])
                case .pending: call.resolve(["status": "pending"])
                case .userCancelled: call.resolve(["status": "cancelled"])
                @unknown default: call.reject("Unknown App Store status.")
                }
            } catch { call.reject("App Store checkout failed. Check unfinished purchases.") }
        }
    }

    // Consumables disappear from this queue after delivery. The signed-in
    // account recovers already delivered time from the server's grant ledger.
    @objc func restore(_ call: CAPPluginCall) {
        guard let account = UUID(uuidString: call.getString("account") ?? "") else {
            call.reject("Sign in to your game account."); return
        }
        Task { @MainActor in
            var list = [[String:String]]()
            for await proof in StoreKit.Transaction.unfinished {
                if let value = self.receipt(proof, account) { list.append(value) }
            }
            call.resolve(["receipts": list])
        }
    }

    @objc func finish(_ call: CAPPluginCall) {
        guard let account = UUID(uuidString: call.getString("account") ?? ""),
              let sku = call.getString("sku"), let id = call.getString("transactionId") else {
            call.reject("Invalid purchase."); return
        }
        Task { @MainActor in
            for await proof in StoreKit.Transaction.unfinished {
                guard case .verified(let item) = proof, String(item.id) == id,
                      item.productID == sku, self.receipt(proof, account) != nil else { continue }
                await item.finish()
                call.resolve()
                return
            }
            call.reject("Purchase is no longer outstanding.")
        }
    }
}
