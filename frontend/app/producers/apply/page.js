import ProducerApplicationForm from '../../../components/ProducerApplicationForm';

export const metadata = {
  title: 'Le Hub des Producteurs',
  description: "Soumettez vos films, séries ou documentaires et suivez leur impact sur StreamWA.",
};

const BENEFITS = [
  { title: 'Revenus transparents', text: 'Une part de chaque revenu publicitaire généré devant votre œuvre vous est reversée, suivie en temps réel.' },
  { title: 'Audience locale', text: "Touchez directement le public ouest-africain, sans dépendre d'une distribution internationale." },
  { title: 'Mise en avant native', text: "Vos œuvres peuvent apparaître dans le flux Reels de découverte de l'accueil." },
];

export default function ProducersApplyPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl sm:text-3xl font-extrabold">Le Hub des Producteurs</h1>
      <p className="text-neutral-400 mt-2 text-sm sm:text-base">
        StreamWA donne aux réalisateurs et producteurs indépendants d'Afrique de l'Ouest un accès
        direct à leur audience, avec un partage de revenus clair.
      </p>

      <div className="grid sm:grid-cols-3 gap-4 my-8">
        {BENEFITS.map((b) => (
          <div key={b.title} className="bg-neutral-900 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-red-500">{b.title}</h3>
            <p className="text-xs text-neutral-400 mt-1.5">{b.text}</p>
          </div>
        ))}
      </div>

      <h2 className="text-lg font-semibold mb-4">Proposer mon catalogue</h2>
      <ProducerApplicationForm />

      <p className="text-xs text-neutral-500 mt-4">
        Chaque candidature est examinée manuellement sous 72h. Une fois approuvé, votre part de
        revenus est fixée par accord et appliquée automatiquement à chaque œuvre publiée.
      </p>
    </main>
  );
}
