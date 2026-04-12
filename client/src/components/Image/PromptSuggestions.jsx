const CATEGORIES = [
  {
    label: 'Landscapes',
    icon: '🏔️',
    prompts: [
      'A majestic mountain range at golden hour with mist in the valleys',
      'A serene tropical beach at sunset with crystal clear water',
      'An ancient forest with rays of sunlight piercing through the canopy',
    ],
  },
  {
    label: 'Portraits',
    icon: '🎭',
    prompts: [
      'A professional portrait of a thoughtful scholar in a library, oil painting style',
      'A fantasy warrior woman in ornate armor, dramatic lighting, photorealistic',
      'An elderly man with kind eyes and a warm smile, portrait photography',
    ],
  },
  {
    label: 'Abstract',
    icon: '🎨',
    prompts: [
      'An abstract explosion of neon colors representing digital consciousness',
      'Geometric shapes morphing into organic forms, minimalist black and white',
      'A swirling galaxy made of paint strokes, vibrant and surreal',
    ],
  },
  {
    label: 'Animals',
    icon: '🦁',
    prompts: [
      'A majestic lion resting on a rock at sunset in the African savanna',
      'An adorable red panda sitting in a snowy bamboo forest',
      'A wolf howling at a full moon, silhouette against a purple sky',
    ],
  },
  {
    label: 'Architecture',
    icon: '🏛️',
    prompts: [
      'A futuristic city skyline at night with flying cars and holographic billboards',
      'Ancient Greek temple ruins overgrown with vines in golden afternoon light',
      'A cozy Japanese tea house surrounded by cherry blossoms in spring',
    ],
  },
  {
    label: 'Fantasy',
    icon: '🐉',
    prompts: [
      'A dragon perched atop a crystal castle in a stormy sky',
      'A mystical wizard casting a spell in an enchanted forest at night',
      'An underwater kingdom with merpeople and glowing bioluminescent sea life',
    ],
  },
];

const PromptSuggestions = ({ onSelect }) => {
  return (
    <div className="space-y-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Prompt ideas</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {CATEGORIES.map((cat) => (
          <div key={cat.label} className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
              <span>{cat.icon}</span>
              {cat.label}
            </p>
            <ul className="space-y-1">
              {cat.prompts.map((p) => (
                <li key={p}>
                  <button
                    onClick={() => onSelect(p)}
                    className="w-full rounded-md px-2 py-1 text-left text-xs text-gray-500 transition hover:bg-primary-50 hover:text-primary-700 line-clamp-2"
                  >
                    {p}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PromptSuggestions;
