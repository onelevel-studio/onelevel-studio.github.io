import { onUser, renamePseudo, loadGame, auth, db, A, F } from './onelevel-id.js';

const $ = id => document.getElementById(id);
const say = text => { $('msg').textContent = text; };
const action = (id, fn) => $(id).onclick = async () => {
  say(''); $(id).disabled = true;
  try { await fn(); } catch (e) { say(e.code ? 'Échec : ' + e.code : e.message); }
  $(id).disabled = false;
};
const nb = n => Number(n || 0).toLocaleString('fr-FR');

onUser(async user => {
  $('guest').hidden = !!user;
  $('account').hidden = !user;
  if (!user) return;
  $('hello').textContent = 'Salut ' + user.pseudo + ' !';
  $('email').textContent = auth.currentUser.email;
  try {
    const p = (await F.getDoc(F.doc(db, 'players', user.uid))).data();
    $('jumpix').textContent = p
      ? `${Object.values(p.completedLevels || {}).filter(Boolean).length} niveaux terminés, ${nb(p.playerCoins)} pièces, ${nb(p.gems)} gemmes`
      : 'pas encore joué';
    const c = await loadGame('clic');
    $('clic').textContent = c ? `${nb(JSON.parse(c.clicExtra || '{}').total)} points gagnés au total` : 'pas encore joué';
  } catch (e) { say('Impossible de charger la progression : ' + e.code); }
});

$('open').onclick = () => $('olBtn').click();
action('rename', async () => {
  await renamePseudo($('pseudo').value.trim());
  say('Pseudo modifié.');
});
// Firebase demande le mot de passe actuel pour les changements sensibles
const confirmUser = () => A.reauthenticateWithCredential(auth.currentUser,
  A.EmailAuthProvider.credential(auth.currentUser.email, $('current').value));
action('changeMail', async () => {
  await confirmUser();
  await A.verifyBeforeUpdateEmail(auth.currentUser, $('newMail').value.trim());
  say('Clique sur le lien reçu à ta nouvelle adresse pour valider.');
});
action('changePass', async () => {
  await confirmUser();
  await A.updatePassword(auth.currentUser, $('newPass').value);
  $('current').value = $('newPass').value = '';
  say('Mot de passe modifié.');
});
action('logout', () => A.signOut(auth));

// Arrivée depuis un jeu : on ouvre l'inscription, puis on renvoie vers le jeu
const params = new URLSearchParams(location.search);
const games = { jumpix: '../Jumpix/', clic: '../clic/' }; // liste fermée : pas de redirection libre
const back = games[params.get('retour')];
let opened = false;
onUser(user => {
  if (!opened && !user && params.has('creer')) $('olBtn').click();
  opened = true;
});
window.addEventListener('onelevel:signup', async () => {
  if (!back) return;
  // Jumpix ne doit pas recopier ce compte dans un nouvel invité
  localStorage.removeItem('jumpix_guest_uid');
  localStorage.removeItem('jumpix_pseudo');
  await A.signOut(auth);
  location.replace(back + '?connexion=1');
});
