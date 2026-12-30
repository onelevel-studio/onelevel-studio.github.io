// OneLevel ID : un compte pour tous les jeux du studio
import { isBadPseudo } from './pseudo-filter.js';
const V = 'https://www.gstatic.com/firebasejs/10.12.0/';
const { initializeApp, getApps } = await import(V + 'firebase-app.js');
const A = await import(V + 'firebase-auth.js');
const F = await import(V + 'firebase-firestore.js');

// Projet Firebase de Jumpix : ses comptes e-mail sont les comptes OneLevel ID
const config = {
  apiKey: 'AIzaSyC-4rJznjrmnnpGtzH3iYEXtwjtaSLWqSg',
  authDomain: 'jumpix-500b7.firebaseapp.com',
  projectId: 'jumpix-500b7',
  storageBucket: 'jumpix-500b7.firebasestorage.app',
  messagingSenderId: '581640767120',
  appId: '1:581640767120:web:283f6f0ac21d1b642f3a15'
};
const app = getApps()[0] ?? initializeApp(config);
const auth = A.getAuth(app);
const db = F.getFirestore(app);
const KEY = 'onelevel_user';
const listeners = [], logoutTasks = [];
let user = null, ready = false;

export const getUser = () => user;
export const onUser = fn => { listeners.push(fn); if (ready) fn(user); };
export const beforeLogout = fn => logoutTasks.push(fn);
const saveRef = game => F.doc(db, 'users', auth.currentUser.uid, 'saves', game);
export const saveGame = (game, data) => F.setDoc(saveRef(game), { data, updatedAt: F.serverTimestamp() });
export const loadGame = async game => (await F.getDoc(saveRef(game))).data()?.data ?? null;

// Interface
document.body.insertAdjacentHTML('beforeend', `
<style>
#olBtn{position:fixed;left:12px;bottom:90px;z-index:15;padding:10px 16px;border:2px solid #fff;border-radius:99px;background:#14213d;color:#fff;font:inherit;cursor:pointer}
#olBox{margin:auto;border:0;border-radius:20px;padding:22px;width:min(340px,92vw);font:inherit;color:#14213d;background:#fff}
#olBox::backdrop{background:#000a}
#olBox input,#olBox button{display:block;width:100%;margin-top:10px;padding:11px;border-radius:10px;border:1px solid #c5cee0;font:inherit;background:#fff;color:#14213d;cursor:pointer}
#olBox input{cursor:text}
#olBox [hidden]{display:none!important}
</style>
<button id="olBtn">OneLevel ID</button>
<dialog id="olBox">
  <h2>OneLevel ID</h2>
  <div id="olOut">
    <input id="olMail" type="email" placeholder="E-mail" autocomplete="email">
    <input id="olPass" type="password" placeholder="Mot de passe (6 caractères min.)" autocomplete="current-password">
    <button id="olLogin">Se connecter</button>
    <button id="olForgot">Mot de passe oublié</button>
    <input id="olPseudo" maxlength="20" placeholder="Pseudo (nouveau compte)">
    <button id="olSignup">Créer un compte</button>
    <p><small>En créant un compte, tu acceptes les <a href="../cgu.html" target="_blank" style="color:inherit">CGU</a> et la <a href="../politique-confidentialite.html" target="_blank" style="color:inherit">politique de confidentialité</a>.</small></p>
  </div>
  <div id="olIn" hidden>
    <p>Connecté : <b id="olName"></b></p>
    <button id="olLogout">Se déconnecter</button>
  </div>
  <p id="olMsg" role="status"></p>
  <button id="olClose">Fermer</button>
</dialog>`);
const $ = id => document.getElementById(id);
const run = fn => async () => {
  $('olMsg').textContent = '';
  try { await fn(); } catch (e) { $('olMsg').textContent = 'Échec : ' + e.code; }
};
function show() {
  $('olBtn').textContent = user ? '👤 ' + user.pseudo : 'OneLevel ID';
  $('olName').textContent = user?.pseudo ?? '';
  $('olOut').hidden = !!user;
  $('olIn').hidden = !user;
}
$('olBtn').onclick = () => $('olBox').showModal();
$('olClose').onclick = () => $('olBox').close();
$('olLogin').onclick = run(() => A.signInWithEmailAndPassword(auth, $('olMail').value, $('olPass').value));
$('olForgot').onclick = run(async () => {
  await A.sendPasswordResetEmail(auth, $('olMail').value);
  $('olMsg').textContent = 'Si un compte existe, un e-mail vient de partir.';
});
$('olLogout').onclick = run(async () => {
  for (const task of logoutTasks) await task(); // si la sauvegarde échoue, on reste connecté
  await A.signOut(auth);
});

const LEVELS = Array.from({ length: 18 }, (_, i) => 'Level' + (i + 1));
// Même document de départ que Jumpix
const DEFAULTS = {
  gameVolume: 0.5, keyboardLayout: 'zqsd', playerCoins: 0, dead: 0, kill: 0, party: 0,
  colorPlayer: 0xAA66CC, skins: {}, face: 'none', hat: 'none', accessories: {}, gems: 0,
  tickets: 0, trail: 'none', deathFx: 'none', completedLevels: {}, bestTimes: {}, bestRanks: {}
};
const say = text => { $('olMsg').textContent = text; };

$('olSignup').onclick = run(async () => {
  const pseudo = $('olPseudo').value.trim(), mail = $('olMail').value.trim(), pass = $('olPass').value;
  if (pseudo.length < 2 || pseudo.includes('/')) return say('2 caractères minimum, sans « / ».');
  if (isBadPseudo(pseudo)) return say('Ce pseudo n’est pas autorisé.');
  if (!mail || pass.length < 6) return say('Indique un e-mail et un mot de passe de 6 caractères minimum.');
  $('olSignup').disabled = true;
  let created = false;
  try {
    await auth.authStateReady();
    // Comme Jumpix : on passe par un invité, puis on le transforme en compte (progression gardée)
    if (!auth.currentUser) { await A.signInAnonymously(auth); created = true; }
    const u = auth.currentUser;
    if (await taken(pseudo, u.uid)) {
      if (created) await A.deleteUser(u);
      return say('Ce pseudo est déjà pris.');
    }
    try {
      await A.linkWithCredential(u, A.EmailAuthProvider.credential(mail, pass));
    } catch (e) {
      if (created) await A.deleteUser(u);
      throw e;
    }
    await savePseudo(u, pseudo);
    refresh(u);
    window.dispatchEvent(new Event('onelevel:signup'));
  } finally { $('olSignup').disabled = false; }
});

// Réserve une fois pour toutes le pseudo OneLevel ID (les règles interdisent de le modifier)
async function claimId(u, name) {
  if (!name || name.includes('/')) return;
  const ref = F.doc(db, 'users', u.uid);
  if ((await F.getDoc(ref)).exists()) return;
  const lower = name.toLowerCase(), batch = F.writeBatch(db);
  batch.set(ref, { pseudo: name, pseudoLower: lower });
  batch.set(F.doc(db, 'ids', lower), { uid: u.uid });
  await batch.commit();
}
async function taken(pseudo, uid) {
  const id = await F.getDoc(F.doc(db, 'ids', pseudo.toLowerCase()));
  return id.exists() && id.data().uid !== uid;
}
async function savePseudo(u, pseudo) {
  await A.updateProfile(u, { displayName: pseudo });
  await u.getIdToken(true); // le jeton ne doit plus dire « anonyme »
  await claimId(u, pseudo);
  const names = { pseudo, pseudoLower: pseudo.toLowerCase() };
  const ref = F.doc(db, 'players', u.uid);
  if ((await F.getDoc(ref)).exists()) await F.updateDoc(ref, names);
  else await F.setDoc(ref, { ...DEFAULTS, ...names });
  localStorage.setItem('jumpix_pseudo', pseudo);
  // Anciens records : nouveau pseudo, sans bloquer en cas d'échec
  await Promise.allSettled(LEVELS.map(level =>
    F.updateDoc(F.doc(db, 'leaderboards', level, 'entries', u.uid), { pseudo })));
}
export { auth, db, A, F };

const params = new URLSearchParams(location.search);
let askLogin = params.has('connexion');
if (!document.querySelector('[data-id-page]')) {
  $('olPseudo').hidden = true;
  $('olSignup').onclick = () => {
    const game = location.pathname.split('/')[1].toLowerCase();
    location.assign('../id/?creer=1&retour=' + game);
  };
}

async function refresh(u) {
  user = null;
  // Les invités anonymes de Jumpix ne sont pas des comptes OneLevel ID
  if (u && !u.isAnonymous) {
    let pseudo = u.displayName || 'Joueur';
    try {
      await claimId(u, u.displayName?.trim());
      pseudo = (await F.getDoc(F.doc(db, 'users', u.uid))).data()?.pseudo || pseudo;
    } catch (e) { console.warn(e); }
    user = { uid: u.uid, pseudo };
    // Copie pratique pour l'affichage. La vraie preuve de connexion reste Firebase Auth.
    localStorage.setItem(KEY, JSON.stringify(user));
  } else localStorage.removeItem(KEY);
  ready = true; show();
  if (askLogin) {
    askLogin = false;
    history.replaceState(null, '', location.pathname);
    if (!user) $('olBox').showModal();
  }
  listeners.forEach(fn => fn(user));
}
A.onAuthStateChanged(auth, refresh);
