/* Firebase client using official Authentication and Realtime Database SDKs.
   Authorization is enforced on Firebase, never by a browser storage flag. */
(() => {
  'use strict';
  let api;
  let auth;
  let db;
  let approved = null;
  let unsubscribeOwner = null;
  const listeners = new Set();
  const changes = () => listeners.forEach(fn => fn(Boolean(approved && approved === auth?.currentUser?.uid)));
  const forgetOwner = () => {
    approved = null;
    unsubscribeOwner?.();
    unsubscribeOwner = null;
    changes();
  };
  const observeOwner = uid => {
    const revoke = () => {
      if (approved !== uid) return;
      forgetOwner();
      if (auth.currentUser?.uid === uid) api.signOut(auth).catch(() => {});
    };
    unsubscribeOwner = api.onValue(api.ref(db, 'mario_admins/' + uid), snapshot => {
      if (snapshot.val() !== true) revoke();
    }, revoke);
  };
  const check = async user => {
    const identity = user?.uid;
    if (!identity) return false;
    const snap = await api.get(api.ref(db, 'mario_admins/' + identity));
    return snap.val() === true;
  };
  const fail = () => { throw new Error('firebase-not-configured'); };
  const ready = (async () => {
    const cfg = window.MARIO_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.authDomain || !cfg.databaseURL || !cfg.projectId || !cfg.appId) return false;
    const database = new URL(cfg.databaseURL);
    if (database.protocol !== 'https:' || !/(\.firebaseio\.com|\.firebasedatabase\.app)$/.test(database.hostname) ||
        database.username || database.password || database.search || database.hash || !['','/'].includes(database.pathname)) {
      throw new Error('invalid-database-url');
    }
    const version = '13.5.1';
    const [appSdk, authSdk, dbSdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/' + version + '/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/' + version + '/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/' + version + '/firebase-database.js')
    ]);
    api = {...authSdk, ...dbSdk};
    const app = appSdk.initializeApp(cfg);
    auth = api.initializeAuth(app, {persistence: api.inMemoryPersistence});
    db = api.getDatabase(app);
    api.onIdTokenChanged(auth, user => {
      if (approved && user?.uid !== approved) forgetOwner();
    });
    return true;
  })().catch(error => {
    console.error('Firebase setup unavailable:', error.code || error.message);
    return false;
  });
  const ensure = async () => {
    if (!await ready || !api || !db) fail();
  };
  const requireOwner = async () => {
    await ensure();
    const user = auth.currentUser;
    if (!user || approved !== user.uid || !await check(user)) {
      forgetOwner();
      throw new Error('owner-required');
    }
  };
  window.MARIOCloud = Object.freeze({
    ready,
    isOwner: () => Boolean(approved && approved === auth?.currentUser?.uid),
    onOwnerChanged(callback) { listeners.add(callback); return () => listeners.delete(callback); },
    async signIn(email, password) {
      await ensure();
      if (approved) forgetOwner();
      try {
        const result = await api.signInWithEmailAndPassword(auth, email, password);
        if (!await check(result.user) || auth.currentUser?.uid !== result.user.uid) throw new Error('owner-required');
        approved = result.user.uid;
        observeOwner(approved);
        changes();
      } catch (error) {
        forgetOwner();
        await api.signOut(auth).catch(() => {});
        throw error;
      }
    },
    async signOut() {
      forgetOwner();
      if (auth) await api.signOut(auth);
    },
    async resetPassword(email) {
      await ensure();
      await api.sendPasswordResetEmail(auth, email);
    },
    async readStore() {
      await ensure();
      return (await api.get(api.ref(db,'mario_store_data'))).val();
    },
    async writeStore(data) {
      await requireOwner();
      await api.set(api.ref(db,'mario_store_data'),data);
    },
    async readOrders() {
      await requireOwner();
      return (await api.get(api.ref(db,'mario_store_data_orders'))).val();
    },
    async watchOrders(callback, onError) {
      await requireOwner();
      return api.onValue(api.ref(db,'mario_store_data_orders'), snapshot => callback(snapshot.val()), onError);
    },
    async createOrder(order) {
      await ensure();
      // Use Firebase push IDs for new orders, distinct from the old four-digit format.
      const target = api.push(api.ref(db,'mario_store_data_orders'));
      const record = {...order,id:'ORD-' + target.key,createdAt:api.serverTimestamp()};
      await api.set(api.ref(db,'mario_store_data_orders/' + record.id),record);
      return {...record,createdAt:Date.now()};
    },
    async updateOrderStatus(id,status) {
      await requireOwner();
      await api.update(api.ref(db,'mario_store_data_orders/' + id),{status});
    },
    async deleteOrder(id) {
      await requireOwner();
      await api.remove(api.ref(db,'mario_store_data_orders/' + id));
    },
    async clearOrders() {
      await requireOwner();
      await api.remove(api.ref(db,'mario_store_data_orders'));
    },
    async restoreOrder(order) {
      await requireOwner();
      const record = {...order};
      delete record.pendingSync;
      await api.set(api.ref(db,'mario_store_data_orders/' + record.id),record);
    }
  });
})();
