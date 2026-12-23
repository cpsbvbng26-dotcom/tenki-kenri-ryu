/-
SPDX-License-Identifier: MIT

Tenki Kenri-ryu: the conditions the site states about itself, as a model.
The site says that Tenki Kenri-ryu is a creative martial art made by Takuya
Nemoto; that it does not recommend violence; that it belongs to no school's
lineage and is related to no school or body; that it has no ranks or licences,
recruits no members, takes no fees and has no succession; and that it uses no real blade.  Lean checks
that these conditions can hold together, that they fix every field, and that
the chronology of the founding neither settles nor contradicts a claim of
lineage.  Whether the pages keep these conditions is checked by
verification/check.js, by the words of the pages, not by Lean.
Written by Claude (Anthropic) at the request of Takuya Nemoto; Claude is not
an author.
-/

import TenkiKenriRyu.Chronology

namespace TenkiKenriRyu

/-- What a site may say about itself, field by field. -/
structure Claims where
  creativeArt : Bool
  recommendsViolence : Bool
  claimsLineage : Bool
  relatedToSchool : Bool
  ranksOrLicences : Bool
  recruitsMembers : Bool
  fees : Bool
  succession : Bool
  realBlades : Bool
deriving DecidableEq, Repr

/-- The conditions the site states. -/
def Conditions (c : Claims) : Prop :=
  c.creativeArt = true ∧ c.recommendsViolence = false ∧ c.claimsLineage = false ∧
  c.relatedToSchool = false ∧ c.ranksOrLicences = false ∧ c.recruitsMembers = false ∧
  c.fees = false ∧ c.succession = false ∧ c.realBlades = false

instance (c : Claims) : Decidable (Conditions c) := by unfold Conditions; infer_instance

/-- The claims as the site states them. -/
def stated : Claims := ⟨true, false, false, false, false, false, false, false, false⟩

/-- The conditions can hold together: the stated claims meet all of them. -/
theorem conditions_consistent : ∃ c, Conditions c := ⟨stated, by decide⟩

/-- The conditions fix every field: any claims that meet them are the stated
claims. -/
theorem conditions_determine (c : Claims) (h : Conditions c) : c = stated := by
  obtain ⟨h1, h2, h3, h4, h5, h6, h7, h8, h9⟩ := h
  cases c
  simp only at h1 h2 h3 h4 h5 h6 h7 h8 h9
  subst h1 h2 h3 h4 h5 h6 h7 h8 h9
  rfl

/-- Without the lineage condition, the other eight do not exclude a claim of
lineage: some claims meet those eight and still fail the conditions.  Shown
for the lineage condition only, the one the paper's provenance bears on. -/
theorem lineage_condition_needed :
    ∃ c, c.creativeArt = true ∧ c.recommendsViolence = false ∧ c.relatedToSchool = false ∧
      c.ranksOrLicences = false ∧ c.recruitsMembers = false ∧ c.fees = false ∧
      c.succession = false ∧ c.realBlades = false ∧ ¬ Conditions c :=
  ⟨{ stated with claimsLineage := true }, by decide⟩

/-- A world: a chronology and the claims made. -/
structure World where
  chronology : List Row
  claims : Claims

/-- The chronology of table 2 is compatible with the stated conditions. -/
theorem chronology_with_conditions : ∃ w : World, w.chronology = table ∧ Conditions w.claims :=
  ⟨⟨table, stated⟩, rfl, by decide⟩

/-- Countermodel: two worlds with the same chronology differ in whether they
claim a lineage.  So a dated chain of records does not settle a claim of
lineage either way; the paper's provenance is not a lineage. -/
theorem chronology_does_not_settle_lineage :
    ∃ w₁ w₂ : World, w₁.chronology = w₂.chronology ∧
      w₁.claims.claimsLineage ≠ w₂.claims.claimsLineage :=
  ⟨⟨table, stated⟩, ⟨table, { stated with claimsLineage := true }⟩, rfl, by decide⟩

end TenkiKenriRyu
