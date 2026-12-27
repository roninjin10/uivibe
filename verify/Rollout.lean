import Std

/-!
The command lane after the first deployment. The model retains the last
issued ID even after cancellation. IDs never wrap. Reports represent either
final outcome, since both retire the command. The model omits presentation,
log contents, the progress stream and the scheduler's interruption mechanism.
-/
namespace Rollout

structure Lane where
  latest : Nat
  running : Bool

inductive Event where
  | deploy
  | cancel
  | finish (id : Nat)

def step (s : Lane) : Event → Lane
  | .deploy => ⟨s.latest + 1, true⟩
  | .cancel => { s with running := false }
  | .finish i => if s.running && s.latest == i then { s with running := false } else s

/-- All earlier IDs are retired, as is the latest if the lane is idle. -/
def retired (s : Lane) (i : Nat) : Prop :=
  i < s.latest ∨ (i = s.latest ∧ s.running = false)

theorem after_switch (s : Lane) : retired (step s .deploy) s.latest :=
  Or.inl (Nat.lt_succ_self _)

theorem after_cancel (s : Lane) : retired (step s .cancel) s.latest :=
  Or.inr ⟨rfl, rfl⟩

theorem permanent {s : Lane} {i : Nat} (h : retired s i) (events : List Event) :
    retired (events.foldl step s) i := by
  induction events generalizing s with
  | nil => exact h
  | cons e rest ih =>
    apply ih
    cases e with
    | deploy =>
      left
      simp only [step]
      unfold retired at h
      omega
    | cancel => exact h.imp_right fun eq => ⟨eq.1, rfl⟩
    | finish j =>
      rw [step]
      split
      · exact h.imp_right fun eq => ⟨eq.1, rfl⟩
      · exact h

/-- Inserting a late completion anywhere in a future trace is unobservable. -/
theorem late_finish {s : Lane} {i : Nat} (h : retired s i) (before after : List Event) :
    (before ++ (.finish i :: after)).foldl step s = (before ++ after).foldl step s := by
  rw [List.foldl_append, List.foldl_append, List.foldl_cons, step]
  have stale := permanent h before
  rcases stale with older | ⟨same, idle⟩
  · simp [Ne.symm (Nat.ne_of_lt older)]
  · simp [idle]

theorem current_finishes (n : Nat) :
    step ⟨n, true⟩ (.finish n) = ⟨n, false⟩ := by simp [step]

end Rollout
