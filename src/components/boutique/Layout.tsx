import type { Product } from "@/lib/boutique-types";
import { Bonsai, Chandelier, DisplayTable, Mannequin, Pedestal, Rack, ShoppingBags } from "./Props";
import { Atrium, Floor, Wing } from "./Architecture";

function chunk<T>(a: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n));
  return out;
}

// rack slots in wing-local coords (x along wing, z across) for the men wing; mirrored for women
const RACK_SLOTS: { along: number; side: 1 | -1 }[] = [
  { along: 16, side: -1 }, { along: 16, side: 1 }, { along: 23, side: -1 }, { along: 23, side: 1 }, { along: 30, side: -1 }, { along: 30, side: 1 },
];

function WingDisplays({ products, wing }: { products: Product[]; wing: "men" | "women" }) {
  const s = wing === "men" ? -1 : 1;
  const garments = products.filter((p) => p.kind !== "bag");
  const mannequinItems = garments.slice(0, 2);
  const racks = chunk(garments.slice(2), 6).slice(0, RACK_SLOTS.length);
  return (
    <group>
      {racks.map((items, i) => {
        const slot = RACK_SLOTS[i]!;
        return <Rack key={i} items={items} position={[s * slot.along, 0, slot.side * 6.4]} rotationY={slot.side > 0 ? Math.PI : 0} />;
      })}
      {mannequinItems.map((p, i) => (
        <Mannequin key={p.id} product={p} position={[s * (19.5 + i * 7), 0, 0]} rotationY={-s * Math.PI / 2} skin={i % 2 ? "white" : "black"} />
      ))}
      <Bonsai position={[s * 33, 0, -5]} scale={0.8} />
      <Bonsai position={[s * 33, 0, 5]} scale={0.8} />
    </group>
  );
}

export function Layout({ products }: { products: Product[] }) {
  const atrium = products.filter((p) => p.collection === "atrium");
  const men = products.filter((p) => p.collection === "men");
  const women = products.filter((p) => p.collection === "women");
  const acc = products.filter((p) => p.collection === "accessories" || p.kind === "bag");
  const tables = chunk(acc, 4).slice(0, 6);
  const tableSlots: [number, number, number][] = [[-4.3, 0, 16], [4.3, 0, 16], [-4.3, 0, 23], [4.3, 0, 23], [-4.3, 0, 30], [4.3, 0, 30]];
  return (
    <group>
      <Floor />
      <Atrium />
      <Wing dir="men" />
      <Wing dir="women" />
      <Wing dir="accessories" />
      <Chandelier />
      {/* central podium */}
      <group>
        <Pedestal radius={3.2} height={0.5} />
        <group position={[0, 0.5, 0]}>
          <Pedestal radius={2} height={0.35} />
        </group>
        <ShoppingBags position={[0, 0.85, 0.6]} />
        <Bonsai position={[0, 0.85, -0.6]} scale={1.15} />
      </group>
      {atrium[0] && <Mannequin product={atrium[0]} position={[-7, 0, 3]} rotationY={0.55} skin="black" />}
      {atrium[1] && <Mannequin product={atrium[1]} position={[7, 0, 3]} rotationY={-0.55} skin="black" />}
      <Bonsai position={[-6.5, 0, -7]} scale={0.9} />
      <Bonsai position={[6.5, 0, -7]} scale={0.9} />
      {/* mezzanine decor */}
      {atrium[0] && <Mannequin product={atrium[0]} position={[-4.5, 5.9, -10.8]} rotationY={0.4} base={false} />}
      {atrium[1] && <Mannequin product={atrium[1]} position={[4.5, 5.9, -10.8]} rotationY={-0.4} skin="white" base={false} />}
      <WingDisplays products={men} wing="men" />
      <WingDisplays products={women} wing="women" />
      {tables.map((items, i) => {
        const slot = tableSlots[i]!;
        return <DisplayTable key={i} items={items} position={slot} rotationY={slot[0] < 0 ? Math.PI / 2 : -Math.PI / 2} />;
      })}
    </group>
  );
}
