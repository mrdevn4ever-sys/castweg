// The platform owns the unfinished-purchase queue, including across restarts.
// The game server owns grants. Never save receipts, prices or grants to disk here.
;(() => {
  'use strict'
  const ids = ['quick7','hands7','nets7','set7'].map(name => 'ch.castaway.brokenbell.' + name)
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
  const prices = new Map()
  let current = null, watching = false, busy = false, queued = false, timer, delay = 5000
  let lastStatus = 'idle'

  function native() {
    const cap = globalThis.Capacitor
    const plugin = cap?.Plugins?.CastawayStore
    if (globalThis.SOLO || !/^https:\/\//.test(globalThis.CASTAWAY_URL || '') ||
        !cap?.isNativePlatform?.() || !['ios','android'].includes(cap.getPlatform?.()) ||
        !['catalog','buy','restore','finish','addListener'].every(key => typeof plugin?.[key] === 'function')) return null
    return plugin
  }

  async function catalog() {
    const store = native()
    prices.clear()
    if (!store) return []
    const {items} = await store.catalog({})
    const products = []
    for (const sku of ids) {
      const item = items.find(p => p.sku === sku)
      if (typeof item?.price !== 'string' || !item.price.trim() || typeof item.title !== 'string') continue
      products.push({sku, price:item.price, title:item.title})
      prices.set(sku,item.price)
    }
    return products
  }

  function disconnect() {
    current = null
    queued = false
    lastStatus = 'idle'
    prices.clear()
    clearTimeout(timer)
    delay = 5000
  }
  function recover() {
    if (!current || globalThis.document?.hidden) return
    if (busy) { queued = true; return }
    // Retries only read paid transactions. They can never open a purchase sheet.
    run(current).catch(() => {})
  }
  function accountFor(account,verify) {
    const store = native()
    if (!store) throw Error('The mobile store is unavailable.')
    if (typeof account !== 'string' || !uuid.test(account) || typeof verify !== 'function')
      throw Error('Sign in to your game account first.')
    if (busy) throw Error('A store request is already open.')
    if (!watching) {
      store.addListener('changed',recover)
      globalThis.document?.addEventListener('visibilitychange',recover)
      globalThis.addEventListener?.('online',recover)
      watching = true
    }
    current = {store,account:account.toLowerCase(),verify}
    return current
  }

  async function deliver(session,receipts,requested) {
    const {account,store,verify} = session
    const completed = [], seen = new Set()
    let firstError
    for (const proof of receipts) {
      try {
        if (current !== session) throw Error('Your game account changed.')
        const {platform,sku,token,transactionId} = proof
        if (platform !== globalThis.Capacitor.getPlatform() || !ids.includes(sku) ||
            (requested && sku !== requested) || typeof token !== 'string' || !token ||
            (platform === 'ios' && (typeof transactionId !== 'string' || !/^[1-9]\d*$/.test(transactionId))))
          throw Error('Store returned an unexpected purchase.')
        const key = platform === 'ios' ? transactionId : token
        if (seen.has(key)) continue
        seen.add(key)
        const receipt = platform === 'ios' ? {platform,sku,token,transactionId} : {platform,sku,token}
        const grant = await verify(Object.freeze(receipt))
        if (grant?.verified !== true || current !== session)
          throw Error('Payment awaits server verification. Check unfinished purchases later.')
        if (grant.revoked === true) { completed.push(grant); continue }
        const identifier = platform === 'ios' ? {transactionId} : {token}
        await store.finish({account,sku,...identifier})
        completed.push(grant)
      } catch (error) {
        // One failed transaction must not prevent delivery of the next.
        firstError ??= error
      }
    }
    if (firstError) throw firstError
    return completed
  }

  async function run(session,sku) {
    const {store,account} = session
    busy = true
    clearTimeout(timer)
    try {
      // Recover an interrupted checkout of this SKU instead of charging twice.
      const {receipts} = await store.restore({account})
      if (session !== current) throw Error('Your game account changed.')
      const matching = sku ? receipts.filter(p => p.sku === sku) : receipts
      if (matching.length || !sku) {
        const grants = await deliver(session,matching,sku)
        if (current === session) {
          delay = 5000
          if (grants.length) lastStatus = 'restored'
        }
        return grants
      }
      const price = prices.get(sku)
      if (!price) throw Error('Refresh the store to check this price.')
      const result = await store.buy({sku,account,price})
      if (session !== current) throw Error('Your game account changed.')
      if (result.status === 'cancelled' || result.status === 'pending') {
        lastStatus = result.status
        return []
      }
      if (result.status !== 'paid' || !result.receipt) throw Error('Payment status is unknown.')
      const grants = await deliver(session,[result.receipt],sku)
      if (current === session) { lastStatus = 'paid'; delay = 5000 }
      return grants
    } catch (error) {
      if (current === session) {
        lastStatus = 'unconfirmed'
        timer = setTimeout(recover,delay)
        delay = Math.min(300000,delay * 2)
      }
      throw error
    } finally {
      busy = false
      if (queued) {
        queued = false
        clearTimeout(timer)
        timer = setTimeout(recover,500)
      }
    }
  }

  globalThis.Payments = Object.freeze({
    available:() => !!native(), catalog, disconnect,
    get lastStatus() { return lastStatus },
    async buy(sku,account,verify) {
      if (!ids.includes(sku) || !prices.has(sku)) throw Error('Select an available store item.')
      return run(accountFor(account,verify),sku)
    },
    async restore(account,verify) {
      return run(accountFor(account,verify))
    }
  })
})()
