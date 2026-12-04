#!/bin/sh
# The photographs the cut-outs are made from, from iNaturalist's open data (CC BY 4.0 or CC0: their makers are named
# in docs/photo-birds-research.md and in ../t0/birds.json). They are kept out of the repository: fetch them, then run
# cut.py on each spec.
cd "$(dirname "$0")" && mkdir -p photos && while read -r id ext; do
  [ -f "photos/$id.$ext" ] || curl -fsS -o "photos/$id.$ext" "https://inaturalist-open-data.s3.amazonaws.com/photos/$id/original.$ext"
done <<LIST
323190593 jpg
383530873 jpg
429300601 jpg
60110305 jpeg
710621812 jpg
722335918 jpg
740327296 jpg
749891686 jpg
98681027 jpeg
LIST
