import { RULES, SIM_SEED, SPECIES, WORLD } from './config.js';
import { Engine } from './core/Engine.js';
import { DecorSystem } from './entities/DecorSystem.js';
import { FloraSystem } from './entities/FloraSystem.js';
import { LeafFallSystem } from './entities/LeafFallSystem.js';
import { Island } from './environment/Island.js';
import { WeatherSystem } from './environment/WeatherSystem.js';
import { Climate } from './simulation/Climate.js';
import { PlantStore } from './simulation/PlantStore.js';
import { SimulationManager } from './simulation/SimulationManager.js';
import { TimeManager } from './simulation/TimeManager.js';
import { UIManager } from './ui/UIManager.js';
import { SeededRandom } from './utils/random.js';

const MAX_VISUAL_SPEED = 3;

const engine = new Engine(document.getElementById('app'));
const climate = new Climate();
const island = new Island(engine.scene, climate, SIM_SEED);
engine.constrainCamera((x, z) => island.heightAt(x, z), 2.5, WORLD.islandRadius * 0.73);

const store = new PlantStore(RULES.plantCapacity);
const timeManager = new TimeManager();
const simulation = new SimulationManager({
  island,
  store,
  rng: new SeededRandom(SIM_SEED),
  timeManager,
  climate,
  seed: SIM_SEED,
});

const flora = new FloraSystem(engine.scene, SPECIES, RULES.plantCapacity);
const leafFall = new LeafFallSystem(engine.scene);
const decor = new DecorSystem(engine.scene, island, SIM_SEED);
const weatherSystem = new WeatherSystem(engine);
simulation.onLightning((target) => weatherSystem.strike(target));
simulation.initialize();

const ui = new UIManager({ simulation, timeManager, store });
flora.loadModels();

{
  const origSetSeed = simulation.setSeed.bind(simulation);
  simulation.setSeed = (seed) => {
    origSetSeed(seed);
    decor.rebuild(simulation.seed);
  };
}

engine.onFrame((delta, elapsed) => {
  simulation.update(delta);
  const visualDelta = simulation.paused ? 0 : delta * Math.min(simulation.speed, MAX_VISUAL_SPEED);
  weatherSystem.update(delta, visualDelta, simulation.weather, simulation.simTime);
  island.tickWater(elapsed, weatherSystem.rainLevel);
  flora.render(store, simulation.weather, elapsed);
  leafFall.update(visualDelta, store, SPECIES, simulation.weather);
  ui.sync();
});

engine.start();