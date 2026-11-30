import type { ApiCategory } from "@/types/category.types";

export const CATEGORY_OBJECT_ID_RE = /^[a-f\d]{24}$/i;
const OBJECT_ID_RE = CATEGORY_OBJECT_ID_RE;

/** Resolve category id from URL/header clicks before the category list has loaded. */
export function resolveCategoryParam(
  categories: ApiCategory[],
  param: string | undefined
): string | undefined {
  const raw = param?.trim();
  if (!raw) return undefined;
  const resolved = resolveCategoryId(categories, raw);
  if (resolved) return resolved;
  if (OBJECT_ID_RE.test(raw)) return raw;
  return undefined;
}

function norm(value: string): string {
  return value.trim().toLowerCase();
}

/** Resolve a category Mongo id from id, slug, name, or alias labels. */
export function resolveCategoryId(
  categories: ApiCategory[],
  labelOrId: string,
  aliases: string[] = []
): string | undefined {
  const raw = labelOrId.trim();
  if (!raw) return undefined;

  if (OBJECT_ID_RE.test(raw)) {
    const byId = categories.find((c) => c._id === raw);
    if (byId) return byId._id;
  }

  const labels = [raw, ...aliases].map(norm).filter(Boolean);

  for (const label of labels) {
    const slugHit = categories.find((c) => norm(c.slug) === label);
    if (slugHit) return slugHit._id;

    const nameHit = categories.find((c) => norm(c.name) === label);
    if (nameHit) return nameHit._id;
  }

  for (const label of labels) {
    const partial = categories.find(
      (c) =>
        norm(c.name).includes(label) ||
        label.includes(norm(c.name)) ||
        norm(c.slug).includes(label.replace(/\s+/g, "-"))
    );
    if (partial) return partial._id;
  }

  return undefined;
}

/** Id of a category's parent, or undefined for a top-level category. */
export function categoryParentId(category: ApiCategory): string | undefined {
  const parent = category.parent;
  if (!parent) return undefined;
  if (typeof parent === "string") return parent;
  if (typeof parent === "object" && "_id" in parent) return parent._id;
  return undefined;
}

export function childCategories(categories: ApiCategory[], parentId: string): ApiCategory[] {
  return categories.filter((c) => categoryParentId(c) === parentId);
}

export function rootCategories(categories: ApiCategory[]): ApiCategory[] {
  return categories.filter((c) => !categoryParentId(c));
}

function syntheticParentCategory(child: ApiCategory, parentId: string): ApiCategory {
  const ref = typeof child.parent === "object" && child.parent ? child.parent : null;
  return {
    _id: parentId,
    tenantId: child.tenantId,
    name: ref?.name ?? "Shop",
    slug: ref?.slug ?? parentId,
    isActive: true,
  };
}

/**
 * One row per parent when the API only returns leaf categories (`isParent: false`).
 * Product scope for each row still uses {@link categoryScopeIds} so child SKUs load.
 */
export function parentDepartmentCategories(categories: ApiCategory[]): ApiCategory[] {
  const byParent = new Map<string, ApiCategory>();
  for (const child of categories) {
    const parentId = categoryParentId(child);
    if (!parentId || byParent.has(parentId)) continue;
    byParent.set(parentId, syntheticParentCategory(child, parentId));
  }
  return [...byParent.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Departments for the mobile categories rail.
 * The store query returns child categories (`isParent: false`), so a parent-only
 * list is empty and the pane never selects anything.
 */
export function departmentCategories(categories: ApiCategory[]): ApiCategory[] {
  const roots = rootCategories(categories);
  if (roots.length > 0) return roots;
  const grouped = parentDepartmentCategories(categories);
  return grouped.length > 0 ? grouped : categories;
}

export function descendantCategoryIds(categories: ApiCategory[], rootId: string): string[] {
  const out: string[] = [];
  const queue = [rootId];
  const seen = new Set(queue);
  while (queue.length) {
    const current = queue.shift()!;
    for (const category of categories) {
      if (categoryParentId(category) === current && !seen.has(category._id)) {
        seen.add(category._id);
        queue.push(category._id);
        out.push(category._id);
      }
    }
  }
  return out;
}

export function categoryScopeIds(categories: ApiCategory[], rootId: string): string[] {
  return [rootId, ...descendantCategoryIds(categories, rootId)];
}

function isDescendantOf(categories: ApiCategory[], categoryId: string, ancestorId: string): boolean {
  let current: string | undefined = categoryId;
  const seen = new Set<string>();
  while (current && !seen.has(current)) {
    if (current === ancestorId) return true;
    seen.add(current);
    const node = categories.find((c) => c._id === current);
    current = node ? categoryParentId(node) : undefined;
  }
  return false;
}

/** Product ids for a department: every subcategory (and self), not only the parent row. */
/** Map a leaf or mid-level category to its department row id (for mobile categories tab). */
export function resolveDepartmentId(
  categories: ApiCategory[],
  departments: ApiCategory[],
  categoryOrId: string
): string | undefined {
  const id = resolveCategoryId(categories, categoryOrId) ?? categoryOrId;
  if (departments.some((d) => d._id === id)) return id;

  const node = categories.find((c) => c._id === id);
  if (!node) return undefined;

  let current: string | undefined = id;
  const seen = new Set<string>();
  while (current && !seen.has(current)) {
    seen.add(current);
    if (departments.some((d) => d._id === current)) return current;
    const cat = categories.find((c) => c._id === current);
    current = cat ? categoryParentId(cat) : undefined;
  }
  return undefined;
}

export function departmentProductScopeIds(categories: ApiCategory[], departmentId: string): string[] {
  if (!categories.length) return [departmentId];
  const under = categories.filter(
    (c) => categoryParentId(c) === departmentId || isDescendantOf(categories, c._id, departmentId)
  );
  if (!under.length) return categoryScopeIds(categories, departmentId);
  return [...new Set([departmentId, ...under.map((c) => c._id)])];
}
