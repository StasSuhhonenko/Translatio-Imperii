# ui/succession

The era-transition / successor-choice modal (M5) — the narrative beat of the game. Presents all
candidates **unranked, in sphere-file data order**, with trait previews and each civ's flavor line;
issues `CHOOSE_SUCCESSOR`. No recommendation, no scores in the skeleton. The modal's data type
`SuccessionCandidate` carries an optional `recommendation?` field — the reserved seam that a future
recommendation engine populates to add highlighting, with no structural change (PLAN §5).
