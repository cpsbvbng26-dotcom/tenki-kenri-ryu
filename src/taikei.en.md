# System

## Where this page stands

Tenki Kenri-ryū is Takuya Nemoto's symbol.
The symbol gives the meaning: what this art holds in esteem.
This page leaves that meaning as it is, and puts the techniques into a form that can be checked.
The symbol gives the meaning; the system gives the form for checking.
The two have different jobs, so neither is evidence for the other.

## Kinds of statement {#kinds}

The statements on this page are of the following 5 kinds.

- Definition (D): a statement that fixes the meaning of a word. It is neither true nor false.
- Postulate (P): a statement that this page assumes as a general fact of statics. This art did not find it.
- Proposition (T): a statement derived from the definitions and postulates. Each has a proof.
- Hypothesis (H): a statement this art tries to check in training. Each says what would make it fail.
- Norm (N): a rule of safety and conduct. It says what is to be done, not what is the case.

How the numbers are kept, and how a statement is withdrawn, is set by the [Revision policy](kaitei.en.html) page.

The propositions hold only inside the model in the next section.
Where the model differs from a human body, the propositions say nothing.

## The model {#model}

- The floor is flat and level.
- The weight of the body is taken as gathered at one point, the centre of gravity G. The point straight below G on the floor is written g.
- The smallest convex polygon enclosing every point where the feet touch the floor is the base of support, written S. S is the intersection of the half-planes {x : nᵢ⋅x ≤ cᵢ}, one for each edge; nᵢ is the outward unit normal of edge i.
- Movement is slow enough that momentum can be neglected. This is called quasi-static.
- The soles cannot pull on the floor. The force of the floor on the feet points up or is zero.

This model does not deal with fast movement, or with recovering balance by momentum.
That lies outside the propositions, and can only be checked in training.

## Definitions {#defs}

- D1 Centre line: the line from the crown of the head to the midpoint between the feet.
- D2 The centre stands: the centre line is vertical and its lower end coincides with g.
- D3 Margin: m(g) = minᵢ (cᵢ − nᵢ⋅g). When g is inside S, this equals the shortest distance from g to the edge of S. When g is outside S, it is negative.
- D4 Balance: m(g) > 0.
- D5 Unbalancing: making the other's margin zero or less before the other can step again.
- D6 Reach r: the longest distance at which one's centre reaches the other without a step. Step length s: the distance one step can carry.
- D7 Distance: let d be the distance between the two centres. Far distance is d > r + s, one-step distance is r < d ≤ r + s, and close distance is d ≤ r.
- D8 The moment: let O = [a, b] be the interval of time during which the other's guard is open. Let τ be the time one's movement takes from its start to contact. The set of start times whose contact falls in O, that is [a − τ, b − τ], is called the moment.
- D9 The three initiatives: let u be the time the other's movement starts and e the time it is spent. A start time t of one's own with t < u is sen no sen, t = u is tai no sen, and t ≥ e is go no sen. No name is given to a start with u < t < e.
- D10 Line: the direction in which one's centre travels during one movement. A movement whose direction stays one and unchanged is a movement of a single line.
- D11 The other's line: the half-line L from the other's centre in the direction of the other's movement.

## Postulates {#postulates}

- P1 A quasi-static body with g inside S can stay standing without stepping. With g outside S, it cannot stay standing unless it steps.
- P2 The force f that a contact without seizing exerts on the other has a non-negative component along the contact normal n (the unit direction into the other's body), and a component along the surface no larger than μ times that. μ is the coefficient of friction.

## Propositions {#propositions}

### T1 The direction of unbalancing

Let S be a convex polygon and g inside S.
The smallest movement that takes g out of the inside of S has size m(g), and it is obtained by moving towards the nearest edge, perpendicular to that edge.

Proof: if g + v is not inside S, then for some edge i, nᵢ⋅(g + v) ≥ cᵢ, so nᵢ⋅v ≥ cᵢ − nᵢ⋅g ≥ m(g).
Since nᵢ has unit length, |v| ≥ nᵢ⋅v ≥ m(g).
Conversely, with j an edge that gives m(g) and v = m(g)nⱼ, we have nⱼ⋅(g + v) = cⱼ, so g + v lies on the edge. ∎

Unbalancing needs the least movement when it is directed towards the nearest edge of the other's base of support.

### T2 The centre of gravity in the natural stance

m(g) equals the radius of the largest circle centred at g that fits in S.
So the g that gives the greatest margin against a push in any direction is a centre of the largest circle inscribed in S.

Proof: a circle with centre g and radius ρ fits in S exactly when ρ ≤ cᵢ − nᵢ⋅g for every edge i, that is, when ρ ≤ m(g). ∎

With the feet open sideways at hip width, S is close to a rectangle that is shallow front to back and long side to side.
The centre of the largest circle inscribed in such a rectangle is not unique; the centres form a segment running side to side.
The midpoint between the feet lies on that segment.
"The weight falls between the feet", in the fundamentals of the body art, is this consequence.

{{FIG:shiji}}

### T3 One-step distance

When d is at one-step distance, one step in reaches, and one step back no longer reaches.
From far distance, one step does not reach.
At close distance, one reaches without stepping in.

Proof: if r < d ≤ r + s, then d − s ≤ r, and d + s > d > r.
If d > r + s, then d − s > r.
That one reaches when d ≤ r is D6 itself. ∎

### T4 Measure before the moment opens

The moment is [a − τ, b − τ].
If τ > 0, the moment begins τ earlier than a, the time the guard opens.
If moreover τ ≥ b − a, the whole moment lies at or before a.

Proof: the right end of the moment is b − τ, and if τ ≥ b − a then b − τ ≤ a. ∎

When the movement takes longer than the opening lasts, starting after seeing the guard open is too late.
The only way to be in time is to estimate a in advance.
The third precept, measure before the moment opens (機前先測), restates this proposition for that case.

### T5 Unbalancing without seizing, and the direction of pulling

Let w be the direction from oneself to the other, and θ the angle between the contact normal n and w.
The component of force that a contact without seizing can exert in the pulling direction −w, towards oneself, is at most fₙ(μ sin θ − cos θ), where fₙ is the normal component.
So at a contact with μ sin θ ≤ cos θ, the other cannot be pulled towards oneself.

Proof: write f = fₙn + fₜt, with t a unit direction along the surface, fₙ ≥ 0 and |fₜ| ≤ μfₙ (P2).
Since −w⋅n = −cos θ and |−w⋅t| ≤ sin θ, f⋅(−w) ≤ −fₙ cos θ + μfₙ sin θ.
The right-hand side is fₙ(μ sin θ − cos θ), which is zero or less when μ sin θ ≤ cos θ. ∎

A contact square on the front of the other has θ = 0, and cannot pull the other whatever μ is.
At a contact with θ of a right angle or more, cos θ ≤ 0 and a pulling component can be exerted; such a contact lies on the side or the back of the other.
So unbalancing that brings the other's centre of gravity towards oneself without seizing can rest only on a contact with μ sin θ > cos θ, or on the momentum of the other's own movement.
The fourth precept, 不握而断, stands on this constraint.

### T6 The directions of the cut are exhausted

Divide the edges of S into three sectors, front, back and side, by the angle between each outward normal and the direction the other faces.
Every movement that takes g out of the inside of S crosses at least one edge, so it falls in one of the three sectors.
The three families of standing techniques, cutting forward, cutting back and cutting to the side, leave nothing out under this division.

Proof: S is the intersection of the half-planes of its edges, so if g + v is not inside S, it is outside the half-plane of some edge or on that edge.
Each edge belongs to exactly one of the three sectors. ∎

## Hypotheses {#hypotheses}

- H1 A stance in which the centre stands needs a larger push to make one step again than a leaning stance. It fails if, when the same person is pushed slowly, the leaning stance is seen again and again to need the same push or a larger one before stepping.
- H2 The half-facing stance enlarges the margin front to back and reduces it to the side. It fails if a person in the half-facing stance, pushed slowly to the side, is seen again and again to step less readily than in a square stance.
- H3 Unbalancing without seizing works best as go no sen. It fails if, training the same paired form with the same receiver, sen no sen or tai no sen is seen again and again to succeed as often or more often.

## Norms {#norms}

- N1 Training with a partner, and breakfalls, are done under a qualified instructor, on a suitable floor such as tatami.
- N2 Unbalancing is trained only at a speed and in a direction in which the receiver can take a breakfall.
- N3 Pushes that check a hypothesis start slow and small.
- N4 Techniques that choke the neck, lock joints or hit vital points are not dealt with.
- N5 The propositions on this page are not used as a guarantee of any result in fighting or in self-defence.

## Where the techniques stand {#map}

Where each fundamental and each domain of the body art falls on this page.

- Standing: D2 and T2.
- Guard: H2.
- Footwork: the step length s of D6.
- Body movement: D10 and D11. It takes one's centre off the other's line L.
- Distance: D7 and T3.
- The moment: D8, D9 and T4.
- Unbalancing: D5, T1, T5 and H3.
- Breakfalls: N1.
- Zanshin: outside this page. It is a stance of judgement, and the model cannot express it.
- Standing techniques: T1 and T6.
- Atemi: D10 and T4.
- Ground techniques: outside the model. The model is for a standing body, and does not express the balance of a body on the floor.
- Breaking holds: outside the model. The force at a seized contact does not take the form of a contact without seizing in P2.

## Limits {#limits}

- The model is quasi-static and does not deal with the momentum of fast movement.
- A human body is not one point; it has joints.
- The propositions hold in the model. How they work in a human body is checked in training, as hypotheses.
- Tenki Kenri-ryū does not guarantee any result in fighting or in self-defence from training.
