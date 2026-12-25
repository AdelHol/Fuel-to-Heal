// Verze s vlastním přihlášením: data jsou ve Firestore a kopie v telefonu, takže zápis funguje i bez signálu.
// Nabízí stejné služby jako claude.ai, zbytek aplikace je společný.
import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  connectAuthEmulator,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocFromCache,
  onSnapshot,
  query,
  where,
  getDocs,
  waitForPendingWrites,
  terminate,
  clearIndexedDbPersistence,
} from 'firebase/firestore';
import { find, label, labels, product } from '../server/off.js';
import { forecast } from '../server/weather.js';

const cfg = window.FIREBASE,
  $ = (i) => document.getElementById(i);
let auth, store, signedIn;
const ready = new Promise((ok) => (signedIn = ok));
// Záznam se ukládá jako text, protože Firestore neumí pole v poli. Datum zůstává zvlášť kvůli výběru období.
const pack = (v) => ({ j: JSON.stringify(v), ...(v.date ? { date: v.date } : {}) }),
  unpack = (s) => JSON.parse(s.data().j);
// Bez signálu se zápis potvrdí hned z kopie v telefonu, server ho dostane později. Odmítnutí se ohlásí.
const send = async (p, ref) => {
  p.catch(() => window.toast?.('Server zápis odmítl. Přihlas se prosím znovu.'));
  // Čtení z kopie počká, až je zápis opravdu v telefonu, takže ho neztratí ani hned zavřená aplikace.
  await getDocFromCache(ref).catch(() => {});
};
const db = {
  doc: (p) => ({
    set: async (v) => send(setDoc(doc(store, p), pack(v)), doc(store, p)),
    delete: async () => send(deleteDoc(doc(store, p)), doc(store, p)),
    onSnapshot: (f, bad) =>
      onSnapshot(
        doc(store, p),
        (s) => f({ exists: s.exists(), data: () => (s.exists() ? unpack(s) : undefined), metadata: s.metadata }),
        bad,
      ),
  }),
  collection: (p) => {
    let q = collection(store, p);
    const o = {
      where: (...a) => ((q = query(q, where(...a))), o),
      onSnapshot: (f, bad) =>
        onSnapshot(q, (s) => f({ docs: s.docs.map((d) => ({ id: d.id, data: () => unpack(d) })) }), bad),
    };
    return o;
  },
};
// Garmin potřebuje klíč na serveru, do stránky nepatří. V téhle verzi zatím není.
const later = { code: 'later' },
  mcp = {
    callTool: () => Promise.reject(later),
    watchTool: (_, __, ___, h) => void setTimeout(() => h({ type: 'error', error: later })),
  };
// Open Food Facts dovolí 10 hledání za minutu. Prvních deset jde hned, další počká, až se místo uvolní.
const sent = [];
const spaced = async (q, search = find) => {
  while (sent.length && sent[0] <= Date.now() - 61000) sent.shift();
  const free = sent.length < 10 ? 0 : sent[sent.length - 10] + 61000 - Date.now();
  sent.push(Date.now() + Math.max(0, free));
  if (free > 0) await new Promise((ok) => setTimeout(ok, free));
  return search(q);
};
window.claude = {
  local: {
    phone: true,
    weather: forecast,
    foods: (q) => spaced(q),
    food: product,
    label,
    labels: (q) => spaced(q, labels),
  },
  use: async (n) => {
    if (n === 'mcp') return mcp;
    if (n !== 'db' && n !== 'user') return null;
    const u = await ready;
    return n === 'db' ? db : { id: async () => u.uid };
  },
};

const LISTS = 'meals plans pain settings weather foods cycle checks body garmin sets vits vitlog'.split(' ');
const ERR = {
  'auth/invalid-credential': 'E-mail nebo heslo nesedí.',
  'auth/user-not-found': 'E-mail nebo heslo nesedí.',
  'auth/wrong-password': 'E-mail nebo heslo nesedí.',
  'auth/invalid-email': 'Tohle není platný e-mail.',
  'auth/email-already-in-use': 'Účet s tímhle e-mailem už existuje, přihlas se.',
  'auth/weak-password': 'Heslo musí mít aspoň 12 znaků.',
  'auth/password-does-not-meet-requirements': 'Heslo musí mít aspoň 12 znaků.',
  'auth/network-request-failed': 'Přihlášení potřebuje internet.',
  'auth/too-many-requests': 'Moc pokusů, zkus to za chvíli.',
  'auth/admin-restricted-operation': 'Nové účty jsou vypnuté.',
};
function loginBox() {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="login"><form id="lf" method="dialog"><h2>Přihlášení</h2>
<p class="note">Po přihlášení uvidíš stejnou historii v telefonu i na počítači.</p>
<p class="note"><b>Poprvé tady?</b> <span>Vyplň e-mail, vymysli si heslo aspoň o 12 znacích a klepni na Založit účet. Každý vidí jen svoje zápisy. Ukládají se u Googlu (Firebase) v projektu, který spravuje autorka aplikace.</span></p>
<div class="form"><label>E-mail<input id="l_mail" type="email" autocomplete="username" required></label><label>Heslo<input id="l_pass" type="password" autocomplete="current-password" minlength="6" required></label></div>
<p class="note" id="l_msg" role="status"></p>
<div class="row"><button class="main" type="submit">Přihlásit</button><button type="button" id="l_new">Založit účet</button><button type="button" id="l_lost">Zapomenuté heslo</button></div></form></dialog>`,
  );
  const say = (t) => ($('l_msg').textContent = t),
    run = (f) => async () => {
      say('Chvíli počkej…');
      try {
        say((await f($('l_mail').value.trim(), $('l_pass').value)) || '');
      } catch (e) {
        say(ERR[e.code] || 'Nepovedlo se to, zkus to znovu.');
      }
    };
  $('login').addEventListener('cancel', (e) => e.preventDefault());
  $('lf').onsubmit = (e) => {
    e.preventDefault();
    run(async (m, p) => void (await signInWithEmailAndPassword(auth, m, p)))();
  };
  $('l_new').onclick = () =>
    $('lf').reportValidity() &&
    run(async (m, p) => {
      if (p.length < 12) throw { code: 'auth/weak-password' };
      await createUserWithEmailAndPassword(auth, m, p);
    })();
  $('l_lost').onclick = () =>
    $('l_mail').reportValidity() &&
    run(async (m) => {
      await sendPasswordResetEmail(auth, m);
      return 'Pokud účet existuje, přijde ti e-mail na změnu hesla.';
    })();
}
function accountRow() {
  document.querySelector('#links ul').insertAdjacentHTML(
    'afterbegin',
    '<li><span><b>Účet</b><small id="syncst"></small></span><button type="button" id="logout">Odhlásit</button></li>' +
      '<li><span><b>Záloha</b><small>Soubor se vším, co máš zapsané. Obsahuje zdravotní údaje, ulož ho na bezpečné místo.</small></span><button type="button" id="backup">Stáhnout</button></li><li><span><b>Verze aplikace</b><small>' +
      new Date(BUILT).toLocaleString('cs-CZ', {
        day: 'numeric',
        month: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }) +
      '</small></span></li>',
  );
  const state = async () => {
    $('syncst').textContent = navigator.onLine
      ? 'Ukládám na server…'
      : 'Bez signálu. Zápisy čekají v telefonu a odešlou se později.';
    if (!navigator.onLine) return;
    await waitForPendingWrites(store);
    $('syncst').textContent = 'Všechno je uložené na serveru.';
  };
  $('openlinks').addEventListener('click', state);
  addEventListener('online', state);
  addEventListener('offline', state);
  state();
  $('backup').onclick = async () => {
    const out = {};
    for (const n of LISTS)
      (await getDocs(collection(store, `data/users/${auth.currentUser.uid}/lists/${n}`))).forEach(
        (d) => ((out[n] ??= {})[d.id] = unpack(d)),
      );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
    a.download = `fuel-to-heal-zaloha-${new Date().toLocaleDateString('sv')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  $('logout').onclick = async () => {
    // Odhlášení smaže kopii v telefonu, proto musí být nejdřív všechno odeslané.
    const sent = await Promise.race([
      waitForPendingWrites(store).then(() => true),
      new Promise((ok) => setTimeout(ok, 4000, false)),
    ]);
    if (!sent) return void ($('syncst').textContent = 'Nejdřív se připoj k internetu, některé zápisy ještě čekají.');
    await signOut(auth);
    await terminate(store);
    await clearIndexedDbPersistence(store).catch(() => {});
    location.reload();
  };
}
// Nová verze se načte sama. Když už je na stránce něco rozepsané, počká na klepnutí, aby se text neztratil.
// Uložené zápisy čekají v telefonu, takže je nové načtení neohrozí.
function updates() {
  const w = navigator.serviceWorker;
  if (!w) return;
  let touched = false;
  addEventListener('input', () => (touched = true), true);
  w.addEventListener('message', (e) => {
    if (!e.data?.version) return;
    e.ports[0]?.postMessage('ok');
    // Stránka už může být z nové verze.
    if (e.data.version === document.querySelector('meta[name=version]')?.content) return;
    if (!touched && !document.querySelector('dialog[open]:not(#login)')) return location.reload();
    $('newver').hidden = false;
  });
  w.startMessages();
  $('newver').onclick = () => location.reload();
  w.register('sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      const look = () => document.visibilityState === 'visible' && reg.update().catch(() => {});
      // Aplikace na ploše zůstává otevřená i dny, proto se ptá i při návratu do ní.
      document.addEventListener('visibilitychange', look);
      setInterval(look, 30 * 60000);
    })
    .catch(() => {});
}
addEventListener('DOMContentLoaded', () => {
  updates();
  loginBox();
  if (!cfg) {
    $('l_msg').textContent = 'Chybí nastavení databáze.';
    return $('login').showModal();
  }
  const app = initializeApp(cfg);
  // Bez podpory přihlašovacích oken, která by stahovala skripty z Googlu.
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  store = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (cfg.emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(store, '127.0.0.1', 8080);
  }
  let was = false;
  onAuthStateChanged(auth, (u) => {
    if (!u) return was || $('login').open || $('login').showModal();
    if (was) return;
    was = true;
    $('login').close();
    accountRow();
    navigator.storage?.persist?.();
    signedIn(u);
  });
});
