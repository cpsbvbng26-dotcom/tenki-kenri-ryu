import Lake
open Lake DSL

package «tenki-kenri-ryu» where
  leanOptions := #[⟨`autoImplicit, false⟩]

@[default_target]
lean_lib TenkiKenriRyu where
