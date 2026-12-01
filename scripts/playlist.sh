#!/usr/bin/env bash
set -euo pipefail

MODE="${1:-}"
DUR_MS="${2:-}"

case "$MODE" in
  chill)
    MS="${DUR_MS:-90000}" # default 90s per chill pattern
    echo "Loading CHILL / AMBIENT playlist (${MS}ms per pattern)..."
    pbz playlist set \
      "XW8HEdQn5ZBb5Ky3k:${MS}" \
      "wDn9FrZh8zZfKweL4:${MS}" \
      "i6zEssHfA9gWDLEwn:${MS}" \
      "pxH7PgGxoM7WPrFWs:${MS}" \
      "KefDiwatDTDmEfHh3:${MS}" \
      "D2xuondCcLLi2jvMr:${MS}" \
      "SgALwZKS3iD6S9x6B:${MS}" \
      "ro9Gei457fBoxop9Y:${MS}" \
      "88HhfactHAxTuT69r:${MS}" \
      "aE5YEvSnbXWsu5ob2:${MS}" \
      "fD8aPb27j4m47PdJg:${MS}" \
      "fHKvcCzXgCPHAtZqF:${MS}" \
      "BbcKgFfeTGiNLuQ4u:${MS}" \
      "LAnnBiQLiNX8QmPNy:${MS}" \
      "796DwxKxJCryCKhrc:${MS}" \
      "Ld385cAb9udaedxtQ:${MS}" \
      "7XT2JNLkLaXc3erFX:${MS}" \
      "8gjB89jqQojktXgc4:${MS}" \
      "FaJD9BrFGvxoSQ2Rg:${MS}"
    sleep 1
    pbz seq playlist
    ;;

  party)
    MS="${DUR_MS:-45000}" # default 45s per party pattern
    echo "Loading PARTY / SOUND-REACTIVE playlist (${MS}ms per pattern)..."
    pbz playlist set \
      "q9xD8TdNBN2ifbzqN:${MS}" \
      "uSDprvKsfmKv722Pw:${MS}" \
      "vkQqtXW8A6A7KAruY:${MS}" \
      "tEu6S5RBBFnKxMjBK:${MS}" \
      "wLcigEuZvtQSBn7jv:${MS}" \
      "RFQ83888m35aJfJMZ:${MS}" \
      "DNbCEwScGHy6iqfY8:${MS}" \
      "6tZ3ig9CKQZST3K7Z:${MS}" \
      "ybaDCt3w7uaB2hsBn:${MS}" \
      "abD4xHabGZPCF4GeY:${MS}" \
      "6ChKWfX6cpCPPMf4K:${MS}" \
      "Sx3GKEEwkpTdfrjAR:${MS}" \
      "fHKvcCzXgCPHAtZqF:${MS}" \
      "hbYk8SfBoCWMkm4B6:${MS}" \
      "j2T5SxxvM7AAArN2A:${MS}" \
      "G46C46EKXRfZJMPTi:${MS}"
    sleep 1
    pbz seq playlist
    ;;

  all)
    MS="${DUR_MS:-60000}" # default 60s per pattern
    echo "Loading ALL FAVORITES playlist (${MS}ms per pattern)..."
    pbz playlist set \
      "XW8HEdQn5ZBb5Ky3k:${MS}" \
      "q9xD8TdNBN2ifbzqN:${MS}" \
      "wDn9FrZh8zZfKweL4:${MS}" \
      "uSDprvKsfmKv722Pw:${MS}" \
      "i6zEssHfA9gWDLEwn:${MS}" \
      "vkQqtXW8A6A7KAruY:${MS}" \
      "pxH7PgGxoM7WPrFWs:${MS}" \
      "tEu6S5RBBFnKxMjBK:${MS}" \
      "KefDiwatDTDmEfHh3:${MS}" \
      "wLcigEuZvtQSBn7jv:${MS}" \
      "D2xuondCcLLi2jvMr:${MS}" \
      "RFQ83888m35aJfJMZ:${MS}" \
      "SgALwZKS3iD6S9x6B:${MS}" \
      "DNbCEwScGHy6iqfY8:${MS}" \
      "ro9Gei457fBoxop9Y:${MS}" \
      "6tZ3ig9CKQZST3K7Z:${MS}" \
      "88HhfactHAxTuT69r:${MS}" \
      "ybaDCt3w7uaB2hsBn:${MS}" \
      "aE5YEvSnbXWsu5ob2:${MS}" \
      "abD4xHabGZPCF4GeY:${MS}" \
      "fD8aPb27j4m47PdJg:${MS}" \
      "6ChKWfX6cpCPPMf4K:${MS}" \
      "Sx3GKEEwkpTdfrjAR:${MS}" \
      "fHKvcCzXgCPHAtZqF:${MS}" \
      "hbYk8SfBoCWMkm4B6:${MS}" \
      "j2T5SxxvM7AAArN2A:${MS}" \
      "G46C46EKXRfZJMPTi:${MS}" \
      "BbcKgFfeTGiNLuQ4u:${MS}" \
      "LAnnBiQLiNX8QmPNy:${MS}" \
      "796DwxKxJCryCKhrc:${MS}" \
      "Ld385cAb9udaedxtQ:${MS}" \
      "7XT2JNLkLaXc3erFX:${MS}" \
      "8gjB89jqQojktXgc4:${MS}" \
      "FaJD9BrFGvxoSQ2Rg:${MS}"
    sleep 1
    pbz seq playlist
    ;;

  *)
    echo "Usage: bash scripts/playlist.sh <chill|party|all> [duration_ms]"
    echo "Examples:"
    echo "  bash scripts/playlist.sh chill        # 11 chill patterns (90s each)"
    echo "  bash scripts/playlist.sh party        # 10 party/sound patterns (45s each)"
    echo "  bash scripts/playlist.sh party 30000  # party playlist, 30s each"
    exit 1
    ;;
esac

echo "Active playlist on Pixelblaze:"
sleep 1
pbz playlist
