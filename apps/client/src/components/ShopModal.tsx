// Магазин — ЗАГЛУШКА. Кнопки покупки ничего не списывают и не вызывают
// API оплаты: показывают тост «скоро». Реальные Stars / TON — на later-шаге.
import { useUiStore } from '../store/useUiStore';
import { hapticNotification } from '../telegram/sdk';

interface Product {
  id: string;
  icon: string;
  name: string;
  price: string;
}

const PRODUCTS: Product[] = [
  { id: 'crystals-100', icon: '💎', name: '100 кристаллов', price: '50 ⭐' },
  { id: 'crystals-500', icon: '💎', name: '500 кристаллов', price: '200 ⭐' },
  { id: 'energy-500', icon: '⚡', name: '500 энергии', price: '30 ⭐' },
  { id: 'starter-pack', icon: '📦', name: 'Стартовый набор', price: '1 TON' },
];

export function ShopModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const showToast = useUiStore((s) => s.showToast);
  if (!open) return null;

  const buy = (p: Product) => {
    hapticNotification('warning');
    showToast(`«${p.name}» — скоро! Оплата Stars / TON появится в следующем обновлении.`);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🛒 Магазин</h2>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>
        <p className="muted">Покупки пока недоступны — это заглушка для Stars / TON.</p>
        <div className="shop-list">
          {PRODUCTS.map((p) => (
            <div key={p.id} className="shop-item">
              <span className="shop-icon">{p.icon}</span>
              <span className="shop-name">{p.name}</span>
              <button className="btn btn-primary" onClick={() => buy(p)}>{p.price}</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
