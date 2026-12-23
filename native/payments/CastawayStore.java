package ch.castaway.brokenbell;

import android.os.Handler;
import android.os.Looper;
import com.android.billingclient.api.*;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;

/** Only single-quantity one-time BUY products. Google Play retains paid, unconsumed
 *  tokens through process death. No local entitlement cache or receipt log. */
@CapacitorPlugin(name = "CastawayStore")
public final class CastawayStore extends Plugin implements PurchasesUpdatedListener {
    static final boolean CONNECTED = false;
    private static final List<String> IDS = Arrays.asList(
        "ch.castaway.brokenbell.quick7", "ch.castaway.brokenbell.hands7",
        "ch.castaway.brokenbell.nets7", "ch.castaway.brokenbell.set7");
    private static final int OK = BillingClient.BillingResponseCode.OK;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final List<Consumer<Boolean>> waiting = new ArrayList<>();
    private BillingClient client;
    private PluginCall checkout;
    private boolean destroyed;

    // One Play connection per bridge, created lazily on connected builds.
    private void connected(PluginCall call, Runnable operation) {
        ui.post(() -> {
            if (destroyed) { call.reject("Store closed."); return; }
            if (client == null) {
                client = BillingClient.newBuilder(getContext())
                    .setListener(this)
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                    .build();
            }
            if (client.isReady()) { operation.run(); return; }
            waiting.add(ready -> {
                if (ready) operation.run();
                else call.reject("Google Play is unavailable. Try again later.");
            });
            if (waiting.size() > 1) return;
            client.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult result) {
                    ui.post(() -> releaseQueue(!destroyed && result.getResponseCode() == OK));
                }
                @Override public void onBillingServiceDisconnected() {
                    ui.post(() -> releaseQueue(false));
                }
            });
        });
    }

    private void releaseQueue(boolean ready) {
        List<Consumer<Boolean>> tasks = new ArrayList<>(waiting);
        waiting.clear();
        for (Consumer<Boolean> task : tasks) task.accept(ready);
    }

    @Override protected void handleOnDestroy() {
        destroyed = true;
        releaseQueue(false);
        checkout = null;
        if (client != null) client.endConnection();
    }

    private void products(PluginCall call, List<String> ids, Consumer<List<ProductDetails>> done) {
        List<QueryProductDetailsParams.Product> items = new ArrayList<>();
        for (String id : ids) items.add(QueryProductDetailsParams.Product.newBuilder()
            .setProductId(id).setProductType(BillingClient.ProductType.INAPP).build());
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(items).build();
        connected(call, () -> client.queryProductDetailsAsync(params, (result, data) -> ui.post(() -> {
            if (destroyed || result.getResponseCode() != OK) call.reject("Google Play could not load prices.");
            else done.accept(data.getProductDetailsList());
        })));
    }

    @PluginMethod public void catalog(PluginCall call) {
        products(call, IDS, list -> {
            JSArray items = new JSArray();
            for (ProductDetails item : list) {
                ProductDetails.OneTimePurchaseOfferDetails offer = item.getOneTimePurchaseOfferDetails();
                if (offer != null && IDS.contains(item.getProductId()))
                    items.put(new JSObject().put("sku", item.getProductId())
                        .put("price", offer.getFormattedPrice()).put("title", item.getName()));
            }
            call.resolve(new JSObject().put("items", items));
        });
    }

    private String account(PluginCall call) {
        String id = call.getString("account");
        try {
            if (id != null && UUID.fromString(id).toString().equals(id)) return id;
        } catch (IllegalArgumentException ignored) {}
        call.reject("Sign in to your game account.");
        return null;
    }

    @PluginMethod public void buy(PluginCall call) {
        String sku = call.getString("sku"), id = account(call);
        if (id == null) return;
        if (!IDS.contains(sku)) { call.reject("Unknown product."); return; }
        // Fresh details avoid launching stale or no longer eligible offers.
        products(call, Collections.singletonList(sku), list -> {
            if (checkout != null) { call.reject("A purchase is already open."); return; }
            for (ProductDetails product : list) {
                if (!product.getProductId().equals(sku)) continue;
                ProductDetails.OneTimePurchaseOfferDetails offer = product.getOneTimePurchaseOfferDetails();
                if (offer == null) break;
                if (!offer.getFormattedPrice().equals(call.getString("price"))) {
                    call.reject("Price changed. Refresh the store."); return;
                }
                BillingFlowParams.ProductDetailsParams.Builder item =
                    BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
                String offerToken = offer.getOfferToken();
                if (offerToken != null && !offerToken.isEmpty()) item.setOfferToken(offerToken);
                BillingFlowParams params = BillingFlowParams.newBuilder().setObfuscatedAccountId(id)
                    .setProductDetailsParamsList(Collections.singletonList(item.build())).build();
                checkout = call;
                BillingResult result = client.launchBillingFlow(getActivity(), params);
                if (result.getResponseCode() != OK && checkout == call) {
                    checkout = null;
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED)
                        notifyListeners("changed", new JSObject());
                    call.reject("Google Play could not start checkout. Check unfinished purchases.");
                }
                return;
            }
            call.reject("This item is currently unavailable.");
        });
    }

    private boolean matches(Purchase purchase, String id, String sku) {
        AccountIdentifiers owner = purchase.getAccountIdentifiers();
        List<String> ids = purchase.getProducts();
        return owner != null && id.equals(owner.getObfuscatedAccountId())
            && ids.size() == 1 && IDS.contains(ids.get(0)) && (sku == null || ids.get(0).equals(sku))
            && purchase.getQuantity() == 1;
    }

    private JSObject receipt(Purchase purchase) {
        return new JSObject().put("platform", "android").put("sku", purchase.getProducts().get(0))
            .put("token", purchase.getPurchaseToken());
    }

    @Override public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        ui.post(() -> {
            if (destroyed) return;
            PluginCall call = checkout;
            int code = result.getResponseCode();
            if (call == null) {
                if (code == OK) notifyListeners("changed", new JSObject());
                return;
            }
            checkout = null;
            if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
                call.resolve(new JSObject().put("status", "cancelled")); return;
            }
            if (code == OK && purchases != null) {
                for (Purchase p : purchases) {
                    if (!matches(p, call.getString("account"), call.getString("sku"))) continue;
                    if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                        call.resolve(new JSObject().put("status", "paid").put("receipt", receipt(p)));
                        if (purchases.size() > 1) notifyListeners("changed", new JSObject());
                        return;
                    }
                    if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                        call.resolve(new JSObject().put("status", "pending")); return;
                    }
                }
            }
            notifyListeners("changed", new JSObject());
            call.reject("Could not confirm payment. Check unfinished purchases.");
        });
    }

    private void owned(PluginCall call, Consumer<List<Purchase>> done) {
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP).build();
        connected(call, () -> client.queryPurchasesAsync(params, (result, list) -> ui.post(() -> {
            if (destroyed || result.getResponseCode() != OK) call.reject("Could not check Google Play purchases.");
            else done.accept(list);
        })));
    }

    @PluginMethod public void restore(PluginCall call) {
        String id = account(call);
        if (id == null) return;
        owned(call, list -> {
            JSArray receipts = new JSArray();
            for (Purchase p : list)
                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED && matches(p, id, null))
                    receipts.put(receipt(p));
            call.resolve(new JSObject().put("receipts", receipts));
        });
    }

    // Invoked by the bridge only after the server commits the grant. Re-read
    // Play so a stale callback cannot consume a different profile's token.
    @PluginMethod public void finish(PluginCall call) {
        String id = account(call), sku = call.getString("sku"), token = call.getString("token");
        if (id == null) return;
        if (token == null || !IDS.contains(sku)) { call.reject("Invalid purchase."); return; }
        owned(call, list -> {
            for (Purchase p : list) {
                if (!token.equals(p.getPurchaseToken())) continue;
                if (!matches(p, id, sku) || p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) {
                    call.reject("Purchase does not match."); return;
                }
                ConsumeParams params = ConsumeParams.newBuilder().setPurchaseToken(token).build();
                client.consumeAsync(params, (result, returned) -> {
                    if (result.getResponseCode() == OK && token.equals(returned)) call.resolve();
                    else call.reject("Google Play will retry confirmation.");
                });
                return;
            }
            call.reject("Purchase is no longer outstanding.");
        });
    }
}
