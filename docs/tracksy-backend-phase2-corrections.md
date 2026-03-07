# Phase 2 — Final Corrections Patch

4 syntax fixes. 1 question answered. Apply these on top of the previous correction brief.

---

## Q: Existing focus blocks — migrate to `status = 'scheduled'` or leave as-is?

**Answer: Migrate all existing rows to `'scheduled'`.** The status column is `NOT NULL`, so every existing row must have a value. `'scheduled'` is the correct semantic choice — any focus block that was created without a status was implicitly a scheduled future block. Leaving them without a value is not possible with `NOT NULL DEFAULT`.

---

## Fix 1: Migration — Two Separate `ALTER TABLE` Statements

PostgreSQL does not support multiple `ADD COLUMN IF NOT EXISTS` clauses in a single `ALTER TABLE`. Split into two statements:

```sql
-- ❌ Wrong (fails in PostgreSQL)
ALTER TABLE site_categories
  ADD COLUMN IF NOT EXISTS is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS source    TEXT    NOT NULL DEFAULT 'auto';

-- ✅ Correct
ALTER TABLE site_categories ADD COLUMN IF NOT EXISTS is_custom BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE site_categories ADD COLUMN IF NOT EXISTS source    TEXT    NOT NULL DEFAULT 'auto';

UPDATE site_categories SET source = 'auto', is_custom = FALSE
  WHERE source IS NULL OR is_custom IS NULL;
```

---

## Fix 2: Focus Block Status Migration — Backfill Required

```sql
-- ✅ Correct — two statements + backfill
ALTER TABLE focus_blocks ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'scheduled';
UPDATE focus_blocks SET status = 'scheduled' WHERE status IS NULL;
```

The `DEFAULT 'scheduled'` handles new rows at insert time. The `UPDATE` backfills all existing rows. Both are needed.

---

## Fix 3: Soft-Cancel DELETE — Use `not(inArray(...))` Not `sql` Tag

```typescript
// ❌ Wrong
sql`${focusBlocks.status} NOT IN ('completed', 'cancelled')`

// ✅ Correct
import { not, inArray } from 'drizzle-orm'

not(inArray(focusBlocks.status, ['completed', 'cancelled']))
```

Full corrected `DELETE` handler:

```typescript
import { db }          from '@/lib/db/client'
import { focusBlocks } from '@/lib/db/schema'
import { eq, and, not, inArray } from 'drizzle-orm'

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { userId } = await requireAuth(request.headers)

  const [updated] = await db
    .update(focusBlocks)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(
      and(
        eq(focusBlocks.id,     params.id),
        eq(focusBlocks.userId, userId),
        not(inArray(focusBlocks.status, ['completed', 'cancelled']))
      )
    )
    .returning({ id: focusBlocks.id })

  if (!updated) {
    return Response.json(
      { error: 'Focus block not found or already cancelled' },
      { status: 404 }
    )
  }
  return Response.json({ ok: true })
}
```

---

## Fix 4: `dayAnnotations` Table Name — Verify Before Use

After adding the `day_annotations` migration and updating `lib/db/schema.ts`, the Drizzle export name follows the project's existing naming convention. **Before writing any query that references this table:**

```typescript
// Read lib/db/schema.ts and find how other tables are named.
// Examples of what it might be — check actual file:
import { dayAnnotations } from '@/lib/db/schema'  // camelCase (most likely)
// or
import { day_annotations } from '@/lib/db/schema'  // snake_case (less common)
```

Use whatever name the schema file exports after you add it — do not assume. Add it to the schema following the exact same pattern as the table directly above or below it in the file.

---

## Revised Final Checklist

All items from the previous checklist remain. Apply these 4 corrections on top:

- [ ] **Fix 1** — `site_categories` migration: two separate `ALTER TABLE` statements
- [ ] **Fix 2** — `focus_blocks` migration: `ADD COLUMN IF NOT EXISTS` + `UPDATE` backfill
- [ ] **Fix 3** — Soft-cancel `DELETE`: `not(inArray(...))` from `drizzle-orm`, not `sql` tag
- [ ] **Fix 4** — Verify `dayAnnotations` export name in `lib/db/schema.ts` after adding migration
