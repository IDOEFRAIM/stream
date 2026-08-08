import CampaignSubmissionForm from '../../components/CampaignSubmissionForm';

export const metadata = {
  title: 'Annoncez sur StreamWA',
  description: "Touchez une audience locale engagée en Afrique de l'Ouest avec des bannières et spots pre-roll.",
};

const BENEFITS = [
  { title: 'Audience locale', text: "Vos publicités s'adressent directement aux utilisateurs de la région, sans intermédiaire occidental." },
  { title: 'Formats légers', text: 'Bannières optimisées et spots pre-roll courts, pensés pour ne jamais alourdir la navigation.' },
  { title: 'Ciblage simple', text: "Choisissez d'être diffusé partout, ou uniquement devant une catégorie de contenu précise." },
];

export default function AdvertisePage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl sm:text-3xl font-extrabold">Annoncez sur StreamWA</h1>
      <p className="text-neutral-400 mt-2 text-sm sm:text-base">
        Une régie publicitaire pensée pour les entreprises locales — bannières et spots vidéo, validés
        manuellement, sans passer par les plateformes publicitaires occidentales.
      </p>

      <div className="grid sm:grid-cols-3 gap-4 my-8">
        {BENEFITS.map((b) => (
          <div key={b.title} className="bg-neutral-900 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-red-500">{b.title}</h3>
            <p className="text-xs text-neutral-400 mt-1.5">{b.text}</p>
          </div>
        ))}
      </div>

      <h2 className="text-lg font-semibold mb-4">Soumettre une campagne</h2>
      <CampaignSubmissionForm />

      <p className="text-xs text-neutral-500 mt-4">
        Chaque demande est examinée manuellement sous 48h. Le paiement (Mobile Money ou virement) est
        confirmé avant l'activation de votre campagne.
      </p>
    </main>
  );
}
