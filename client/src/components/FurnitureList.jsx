import FurniturePreview from './FurniturePreview.jsx';

// Left column: every product with its name, dimensions and texture.
export default function FurnitureList({ items, textures, selectedId, onSelect }) {
  return (
    <section className="panel">
      <h2>Products</h2>
      <ul className="product-list">
        {items.map((item) => {
          const texture = textures.find((t) => t.id === item.textureId);
          return (
            <li key={item.id}>
              <button
                className={`product-card ${item.id === selectedId ? 'selected' : ''}`}
                onClick={() => onSelect(item.id)}
              >
                <FurniturePreview
                  name={item.name}
                  length={item.length}
                  width={item.width}
                  height={item.height}
                  maxDimension={item.maxDimension}
                  texture={texture}
                  size="small"
                />
                <div className="product-info">
                  <strong>{item.name}</strong>
                  <span className="dims">
                    L {item.length} × W {item.width} × H {item.height} mm
                  </span>
                  <span className="texture-name">{texture?.name}</span>
                  {item.isCustomized && <span className="badge">Customized</span>}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
