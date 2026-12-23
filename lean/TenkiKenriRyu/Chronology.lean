/-
SPDX-License-Identifier: MIT

Tenki Kenri-ryu: the chronology of its founding, as table 2 of the paper
(DOI 10.5281/zenodo.25253067) gives it, with the conversion from UTC to
Japan time that section 3.2 uses.  Lean checks that the table is a valid,
strictly increasing chain of times in 2026, that the first appearance of the
name precedes every other row, and the conversion of the two timestamps of
section 3.2.  Lean does not check that a row matches the git history: the
script verification/check_lean.js compares each row with the history.  None
of this shows that any record is authentic, that the art is effective, or
anything about lineage.
Written by Claude (Anthropic) at the request of Takuya Nemoto; Claude is not
an author.
-/

namespace TenkiKenriRyu

/-- Days of each month of 2026 (not a leap year). -/
def monthDays : Nat → Nat
  | 1 => 31 | 2 => 28 | 3 => 31 | 4 => 30 | 5 => 31 | 6 => 30
  | 7 => 31 | 8 => 31 | 9 => 30 | 10 => 31 | 11 => 30 | 12 => 31
  | _ => 0

def ValidDate (m d : Nat) : Prop := 1 ≤ m ∧ m ≤ 12 ∧ 1 ≤ d ∧ d ≤ monthDays m

instance (m d : Nat) : Decidable (ValidDate m d) := by unfold ValidDate; infer_instance

/-- Day of the year 2026, from 1. -/
def dayOfYear (m d : Nat) : Nat := ((List.range (m - 1)).map (fun i => monthDays (i + 1))).sum + d

/-- Seconds in a day, and the offset of Japan time from UTC. -/
def daySeconds : Nat := 86400
def jstOffset : Nat := 9 * 3600

def hms (h m s : Nat) : Nat := h * 3600 + m * 60 + s

/-- A time of 2026 as (day of the year, second of the day). -/
structure Stamp where
  day : Nat
  sec : Nat
deriving DecidableEq, Repr

/-- UTC to Japan time: add nine hours, carrying into the next day. -/
def toJst (t : Stamp) : Stamp :=
  if t.sec + jstOffset < daySeconds then ⟨t.day, t.sec + jstOffset⟩
  else ⟨t.day + 1, t.sec + jstOffset - daySeconds⟩

/-- A chain: each element is related to the next.  Core Lean 4.15 has no
`List.Chain'`, so it is defined here. -/
def Chain {α : Type} (R : α → α → Prop) : List α → Prop
  | a :: b :: l => R a b ∧ Chain R (b :: l)
  | _ => True

def decChain {α : Type} (R : α → α → Prop) [DecidableRel R] : (l : List α) → Decidable (Chain R l)
  | [] => isTrue trivial
  | [_] => isTrue trivial
  | a :: b :: l =>
    match decChain R (b :: l) with
    | isTrue h => if hab : R a b then isTrue ⟨hab, h⟩ else isFalse (fun h' => hab h'.1)
    | isFalse h => isFalse (fun h' => h h'.2)

instance {α : Type} (R : α → α → Prop) [DecidableRel R] (l : List α) : Decidable (Chain R l) :=
  decChain R l

/-- Strict order of times. -/
def Stamp.lt (a b : Stamp) : Prop := a.day < b.day ∨ (a.day = b.day ∧ a.sec < b.sec)

instance (a b : Stamp) : Decidable (Stamp.lt a b) := by unfold Stamp.lt; infer_instance

/-- Where the first commit of a row is. -/
inductive Repo where
  | profile        -- cpsbvbng26-dotcom
  | solitarySchool -- solitary-school
  | tenki          -- tenki-kenri-ryu
deriving DecidableEq, Repr

/-- One row of table 2: the day and time in Japan time, the repository and the
short hash of the first commit of the day, and the number of commits of that
day on main (none for the two rows outside tenki-kenri-ryu). -/
structure Row where
  month : Nat
  day : Nat
  time : Nat
  repo : Repo
  commit : String
  count : Option Nat
deriving Repr

def Row.stamp (r : Row) : Stamp := ⟨dayOfYear r.month r.day, r.time⟩

/-- The first row of table 2: the first appearance of the name. -/
def firstRow : Row := ⟨9, 15, hms 17 1 2, .profile, "b64d37c", none⟩

/-- Table 2 of the paper, in order. -/
def table : List Row := firstRow :: [
  ⟨9, 16, hms 5 58 12, .solitarySchool, "68c86e6", none⟩,
  ⟨12, 1, hms 10 22 34, .tenki, "2106f51", some 59⟩,
  ⟨12, 3, hms 19 35 19, .tenki, "2c4d9bd", some 17⟩,
  ⟨12, 4, hms 0 8 7, .tenki, "7797ea9", some 22⟩,
  ⟨12, 7, hms 16 55 2, .tenki, "ec85b8e", some 6⟩,
  ⟨12, 8, hms 8 37 19, .tenki, "880f9d7", some 10⟩,
  ⟨12, 10, hms 13 4 26, .tenki, "e2d9219", some 9⟩,
  ⟨12, 11, hms 13 33 7, .tenki, "0c9b218", some 11⟩,
  ⟨12, 15, hms 8 53 25, .tenki, "82917cf", some 37⟩
]

/-- Every row is a valid date of 2026 and a valid time of day. -/
theorem table_valid : ∀ r ∈ table, ValidDate r.month r.day ∧ r.time < daySeconds := by
  decide

/-- The rows are strictly increasing in time. -/
theorem table_chain : Chain (fun a b : Row => Stamp.lt a.stamp b.stamp) table := by
  decide

/-- In any chain of a transitive relation, the head is related to every later
element.  Proved by induction, for every list, not only for the table. -/
theorem head_rel_of_chain {α : Type} {R : α → α → Prop}
    (trans : ∀ a b c, R a b → R b c → R a c) :
    ∀ (a : α) (l : List α), Chain R (a :: l) → ∀ b ∈ l, R a b := by
  intro a l
  induction l generalizing a with
  | nil => intro _ b hb; cases hb
  | cons x xs ih =>
    intro h b hb
    have hax : R a x := h.1
    have hrest : Chain R (x :: xs) := h.2
    cases hb with
    | head => exact hax
    | tail _ hb' => exact trans _ _ _ hax (ih x hrest b hb')

theorem Stamp.lt_trans (a b c : Stamp) (h1 : Stamp.lt a b) (h2 : Stamp.lt b c) :
    Stamp.lt a c := by
  unfold Stamp.lt at *
  omega

/-- The first appearance of the name (2026-09-15, 17:01:02 Japan time)
precedes every other row of the table. -/
theorem first_appearance_precedes_all :
    ∀ r ∈ table.tail, Stamp.lt firstRow.stamp r.stamp := by
  have h := head_rel_of_chain (R := fun a b : Row => Stamp.lt a.stamp b.stamp)
    (fun a b c h1 h2 => Stamp.lt_trans _ _ _ h1 h2)
  exact h _ _ table_chain

/-- The name was set up as the name of a creative martial art on 2026-12-01,
77 days after its first appearance. -/
theorem founding_gap : dayOfYear 12 1 - dayOfYear 9 15 = 77 := by decide

/-- Section 3.2: the commit b64d37c was made at 2026-09-15T08:01:02Z, which is
2026-09-15 17:01:02 in Japan time; the commit 68c86e6 was made at
2026-09-15T20:58:12Z, which is 2026-09-16 05:58:12 in Japan time.  So only the
first falls on 2026-09-15 in Japan time. -/
theorem first_appearance_in_jst :
    toJst ⟨dayOfYear 9 15, hms 8 1 2⟩ = ⟨dayOfYear 9 15, hms 17 1 2⟩ ∧
    toJst ⟨dayOfYear 9 15, hms 20 58 12⟩ = ⟨dayOfYear 9 16, hms 5 58 12⟩ := by
  decide

/-- The two timestamps of section 3.2 fall on different days in Japan time,
though they share a day in UTC. -/
theorem same_utc_day_different_jst_day :
    (toJst ⟨dayOfYear 9 15, hms 8 1 2⟩).day ≠ (toJst ⟨dayOfYear 9 15, hms 20 58 12⟩).day := by
  decide

/-- The counts of the eight rows inside tenki-kenri-ryu add to 171.  With the
6 commits of 2026-12-12, the 2 of 2026-12-14 and the 1 of 2026-12-16 that the
paper names outside the table, main had 180 commits at efc95fc. -/
theorem counts_total :
    (table.filterMap Row.count).sum = 171 ∧ (table.filterMap Row.count).sum + 6 + 2 + 1 = 180 := by
  decide

end TenkiKenriRyu
