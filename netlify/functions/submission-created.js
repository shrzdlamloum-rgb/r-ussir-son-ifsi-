// Se lance automatiquement à chaque commande envoyée depuis le site (formulaire « commande »).
// Envoie :
//   1. à la vendeuse : un bon de commande prêt à imprimer ;
//   2. à l'acheteur : un mail de confirmation de sa commande.
//
// Seul réglage à mettre dans Netlify (Project configuration > Environment variables) :
//   MAIL_MOT_DE_PASSE  mot de passe pour application du compte Apple (jamais le mot de passe habituel)

const nodemailer = require('nodemailer');

const echapper = (t) => String(t == null ? '' : t)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CHOCOLAT = '#3B2620', NOISETTE = '#8A5A3B', CREME = '#F6EEE4', SABLE = '#DCC7AB';

function ligne(titre, valeur) {
  return `<tr><td style="padding:6px 0;color:${NOISETTE};width:170px;vertical-align:top">${titre}</td><td style="padding:6px 0;font-weight:600">${echapper(valeur)}</td></tr>`;
}

function bonDeCommande(c, date) {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#fff;font-family:Arial,Helvetica,sans-serif;color:${CHOCOLAT}">
<div style="max-width:680px;margin:0 auto;padding:32px">
  <table style="width:100%;border-bottom:2px solid ${CHOCOLAT};padding-bottom:12px"><tr>
    <td style="font-family:Georgia,serif;font-size:26px;font-weight:bold">réussir.son.ifsi</td>
    <td style="text-align:right;font-size:14px">Bon de commande<br><b style="font-size:18px">${echapper(c.numero)}</b><br>${date}</td>
  </tr></table>

  <h2 style="font-family:Georgia,serif;margin:28px 0 8px">Article</h2>
  <table style="width:100%;font-size:15px">${ligne('Article', c.article)}${ligne('Prix', c.prix)}${ligne('Paiement prévu', c.paiement)}${ligne('Livraison', c.livraison)}${c.protection ? ligne('Protection colis', c.protection) : ''}</table>

  <h2 style="font-family:Georgia,serif;margin:28px 0 8px">Acheteur</h2>
  <table style="width:100%;font-size:15px">${ligne('Nom', `${c.prenom} ${c.nom}`)}${ligne('Mail', c.email)}${ligne('Téléphone', c.telephone)}</table>

  ${c.point_relais ? `<h2 style="font-family:Georgia,serif;margin:28px 0 8px">Point relais choisi</h2>
  <div style="border:2px solid ${CHOCOLAT};border-radius:10px;padding:14px 22px;font-size:16px;line-height:1.5;margin-bottom:8px"><b>${echapper(c.livraison)}</b><br>${echapper(c.point_relais)}</div>` : ''}
  <h2 style="font-family:Georgia,serif;margin:28px 0 8px">Adresse de l'acheteur</h2>
  <div style="border:2px dashed ${CHOCOLAT};border-radius:10px;padding:18px 22px;font-size:17px;line-height:1.5">
    <b>${echapper(c.prenom)} ${echapper(c.nom)}</b><br>${echapper(c.adresse)}<br>${c.complement ? echapper(c.complement) + '<br>' : ''}${echapper(c.code_postal)} ${echapper(c.ville)}<br>${echapper(c.telephone)}
  </div>
  ${c.message ? `<h2 style="font-family:Georgia,serif;margin:28px 0 8px">Message de l'acheteur</h2><p style="font-size:15px;margin:0">${echapper(c.message)}</p>` : ''}

  <h2 style="font-family:Georgia,serif;margin:28px 0 8px">À remplir</h2>
  <table style="width:100%;font-size:15px">
    <tr><td style="padding:10px 0;width:50%">☐ Paiement reçu le : ____ / ____ / ________</td><td>☐ Colis envoyé le : ____ / ____ / ________</td></tr>
    <tr><td colspan="2" style="padding:10px 0">Numéro de suivi : ______________________________________________</td></tr>
  </table>
  <div style="margin-top:28px;background:${CREME};border-radius:10px;padding:14px 18px;font-size:13px;line-height:1.6">
    <b>Pour l'étiquette :</b> crée-la sur le site du transporteur (${echapper(c.livraison)}) ou sur un comparateur comme Boxtal, en recopiant ${c.point_relais ? 'le point relais et ' : ''}les coordonnées ci-dessus.
    Indique toujours <b>le mail et le téléphone de l'acheteur</b> : le transporteur lui enverra le suivi du colis.${c.protection ? `<br><b>Protection colis payée par l'acheteur :</b> coche l'option assurance en créant l'étiquette (${echapper(c.protection)}).` : ''}
  </div>
</div></body></html>`;
}

function confirmation(c) {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:${CREME};font-family:Arial,Helvetica,sans-serif;color:${CHOCOLAT}">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <p style="font-family:Georgia,serif;font-size:24px;font-weight:bold;margin:0 0 24px">réussir.son.ifsi</p>
  <div style="background:#FCF9F5;border-radius:18px;padding:28px">
    <h1 style="font-family:Georgia,serif;font-size:26px;margin:0 0 12px">Merci ${echapper(c.prenom)}, ta commande est bien enregistrée</h1>
    <p style="margin:0 0 18px;line-height:1.6">Voici le récapitulatif de ta commande n° <b>${echapper(c.numero)}</b>.</p>
    <table style="width:100%;font-size:15px;border-top:1px solid ${SABLE};border-bottom:1px solid ${SABLE};margin-bottom:18px">
      ${ligne('Article', c.article)}${ligne('Prix', c.prix)}${ligne('Paiement', c.paiement)}
      ${ligne('Livraison', c.livraison)}${c.protection ? ligne('Protection colis', 'incluse') : ''}${c.point_relais ? ligne('Point relais', c.point_relais) : ligne('Livraison à', `${c.adresse}, ${c.code_postal} ${c.ville}`)}
    </table>
    <p style="margin:0 0 12px;line-height:1.6">Je prépare ton colis dès réception de ton paiement${c.paiement !== 'Carte bancaire' ? ` (pense à indiquer ton numéro de commande <b>${echapper(c.numero)}</b> dans ton paiement ${echapper(c.paiement)})` : ''}.</p>
    <p style="margin:0 0 12px;line-height:1.6">Dès que ton colis part, le transporteur t'envoie un mail avec son numéro de suivi, puis te prévient à chaque étape jusqu'à la livraison.</p>
    <p style="margin:0;line-height:1.6">Une question ? Réponds simplement à ce mail.</p>
  </div>
  <p style="font-size:13px;color:${NOISETTE};margin-top:20px">@réussir.son.ifsi3</p>
</div></body></html>`;
}

exports.handler = async (event) => {
  const { payload } = JSON.parse(event.body);
  if (!payload || payload.form_name !== 'commande') return { statusCode: 200 };

  // Réglages iCloud écrits ici (ils ne sont pas secrets) ; seul le mot de passe d'application vient de Netlify.
  const MAIL_SERVEUR = 'smtp.mail.me.com';
  const MAIL_PORT = 587;
  const MAIL_ADRESSE = 'shrzd.lamloum@icloud.com';
  const MAIL_VENDEUSE = 'shrzd.lamloum@icloud.com';
  const { MAIL_MOT_DE_PASSE } = process.env;
  if (!MAIL_SERVEUR || !MAIL_ADRESSE || !MAIL_MOT_DE_PASSE) {
    console.log('Commande reçue, mais l\'envoi des mails n\'est pas encore réglé.');
    return { statusCode: 200 };
  }

  const c = payload.data || {};
  const date = new Date(payload.created_at || Date.now()).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
  const port = Number(MAIL_PORT || 587);
  const transport = nodemailer.createTransport({
    host: MAIL_SERVEUR, port, secure: port === 465,
    auth: { user: MAIL_ADRESSE, pass: MAIL_MOT_DE_PASSE }
  });
  const expediteur = `"réussir.son.ifsi" <${MAIL_ADRESSE}>`;

  await transport.sendMail({
    from: expediteur,
    to: MAIL_VENDEUSE || MAIL_ADRESSE,
    replyTo: c.email,
    subject: `Nouvelle commande ${c.numero} : ${c.article}`,
    html: bonDeCommande(c, date)
  });
  if (c.email) {
    await transport.sendMail({
      from: expediteur,
      to: c.email,
      replyTo: MAIL_VENDEUSE || MAIL_ADRESSE,
      subject: `Ta commande ${c.numero} est bien enregistrée`,
      html: confirmation(c)
    });
  }
  return { statusCode: 200 };
};
