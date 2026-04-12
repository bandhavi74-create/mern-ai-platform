const PromptHistory = ({ history, onSelect }) => {
  if (!history?.length) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Recent prompts</p>
      <ul className="space-y-1">
        {history.slice(0, 20).map((item) => (
          <li key={item._id}>
            <button
              onClick={() => onSelect(item.prompt)}
              className="w-full rounded-lg border border-gray-100 bg-white px-3 py-2 text-left shadow-sm transition hover:border-primary-200 hover:bg-primary-50"
            >
              <p className="line-clamp-2 text-xs text-gray-700">{item.prompt}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">
                  {item.size || '1024x1024'}
                </span>
                <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">
                  {item.quality || 'standard'}
                </span>
                <span className="ml-auto text-[10px] text-gray-400">
                  {new Date(item.createdAt).toLocaleDateString()}
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default PromptHistory;
