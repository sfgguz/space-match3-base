// Экран «База»: сетка зданий, апгрейд через API (цена и списание — на сервере).
import { BuildingCard } from '../components/BuildingCard';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';

export function BaseScreen() {
  const buildings = useGameStore((s) => s.buildings);
  const user = useGameStore((s) => s.user);
  const setScreen = useUiStore((s) => s.setScreen);

  return (
    <div className="screen">
      <h1>🪐 Моя база</h1>
      <p className="muted">
        {user ? `Пилот ${user.firstName}, добро пожаловать на станцию!` : 'Добро пожаловать на станцию!'}
        {' '}Собирай кристаллы в «Звёздной добыче», сбивай станции в «Космическом бою»,
        добывай ресурсы и улучшай здания.
      </p>
      {buildings.length === 0 ? (
        <p className="muted center">Здания загружаются…</p>
      ) : (
        <div className="buildings-grid">
          {buildings.map((b) => (
            <BuildingCard key={b.id} building={b} />
          ))}
        </div>
      )}
      <button className="btn btn-accent btn-block" onClick={() => setScreen('play')}>
        ▶ Играть
      </button>
    </div>
  );
}
