import { describe, expect, it } from "vitest";
import { garmentOf, tintTexel, useAppearance } from "@/components/mall/appearance";

describe("garmentOf", () => {
  it("finds the boy's shirt and trousers but not his skin or shoes", () => {
    expect(garmentOf("boy", 250, 107, 65)).toBe("top");
    expect(garmentOf("boy", 97, 123, 206)).toBe("bottom");
    expect(garmentOf("boy", 238, 185, 147)).toBeNull();
    expect(garmentOf("boy", 207, 123, 86)).toBeNull();
  });
  it("finds the girl's top and skirt but not her skin or shoes", () => {
    expect(garmentOf("girl", 242, 206, 134)).toBe("top");
    expect(garmentOf("girl", 138, 95, 213)).toBe("bottom");
    expect(garmentOf("girl", 224, 165, 126)).toBeNull();
    expect(garmentOf("girl", 61, 61, 68)).toBeNull();
  });
});

describe("outfit customization", () => {
  it("tints clothing texels toward the chosen hex while keeping shading", () => {
    const [r, g, b] = tintTexel(240, 100, 60, "#2f3f6b");
    expect(b).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(g);
  });

  it("switches between boy and girl and stores top and bottom colors", () => {
    const st = useAppearance.getState();
    st.setCharacter("girl");
    st.setTop("#ece6da");
    st.setBottom("#7e2f3b");
    expect(useAppearance.getState().character).toBe("girl");
    expect(useAppearance.getState().top).toBe("#ece6da");
    expect(useAppearance.getState().bottom).toBe("#7e2f3b");
  });
});
