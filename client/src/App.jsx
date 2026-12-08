import { useEffect, useState } from 'react';
import { getFurniture, getTextures } from './api.js';
import FurnitureList from './components/FurnitureList.jsx';
import ConfigEditor from './components/ConfigEditor.jsx';

export default function App() {
  const [furniture, setFurniture] = useState([]);
  const [textures, setTextures] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load the products (with their saved configuration) and textures once, on page load.
  useEffect(() => {
    Promise.all([getFurniture(), getTextures()])
      .then(([items, skins]) => {
        setFurniture(items);
        setTextures(skins);
        if (items.length) setSelectedId(items[0].id);
      })
      .catch((err) => setError(`Could not load furniture: ${err.message}`))
      .finally(() => setLoading(false));
  }, []);

  // Called by the editor after the server confirms a save or reset.
  function handleUpdated(updated) {
    setFurniture((items) => items.map((item) => (item.id === updated.id ? updated : item)));
  }

  const selected = furniture.find((item) => item.id === selectedId);

  return (
    <div className="app">
      <header className="app-header">
        <h1>OnyxView</h1>
        <p>Furniture Configurator</p>
      </header>

      {loading && <p className="status">Loading furniture…</p>}
      {error && <p className="status status-error">{error}</p>}

      {!loading && !error && (
        <main className="layout">
          <FurnitureList
            items={furniture}
            textures={textures}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          {selected && (
            <ConfigEditor
              key={selected.id} /* fresh editor state for each product */
              item={selected}
              textures={textures}
              onUpdated={handleUpdated}
            />
          )}
        </main>
      )}
    </div>
  );
}
