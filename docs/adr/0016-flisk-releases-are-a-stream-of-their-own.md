# ADR-0016: Flisk's releases are a stream of their own

- Status: Accepted (2026-12-31). Builds on [ADR 0013](0013-flisk-press-publishes-stories-by-itself.md).

## Context

The owner's first ask was two streams, as GitHub has them: our own software updates, and cool things from elsewhere. The blog had only the second.

## Decision

```mermaid
flowchart LR
  subgraph Inputs
    T[Git tags of public flisk-sh repos]
    C[_data/catalog.yml]
    R[Ranker]
    V[VOTO]
  end
  subgraph Press["Flisk Press, fixed templates, daily"]
    RL[press/releases.mjs]
    BL[press/build.mjs]
  end
  subgraph Outputs
    A[flisk.si/blog/releases: changelog and a page per release]
    N[flisk.si/blog/new: what was added]
    B[flisk.si/blog: trends and topics]
    M[VOTO product pages]
  end
  T --> RL --> A
  C --> RL --> N
  R --> BL --> B
  V --> BL
  B --> M
```

- A release is a version tag. Its lines are the commit titles since the tag before, without upkeep. No model writes them.
- Every release is looked at, and one with two or more such lines has a page. Search engines are asked to index it from four lines up: Google indexes few of our pages (68 of about 7,800 on 2026-12-31), so thin ones stay out.
- [updates.flisk.si](https://updates.flisk.si) stays the notification for the big ones. The changelog links it.

## Not done

- Publishing to flisk.sh's blog, Toolradar and other outside tools: each needs its own account or repository, and a post there cannot be taken back.

## Consequences

- A release reads only as well as its commit titles.
- A new public repository with tags joins by itself.
