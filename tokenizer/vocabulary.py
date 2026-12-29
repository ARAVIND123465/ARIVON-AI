"""Vocabulary management for ArvionLM (Arvion AI).

This module builds, saves, loads, and validates a deterministic
character-level vocabulary for ArvionLM using only Python standard libraries.

Mappings created:
- stoi (string-to-index): maps each token/character to a unique integer ID.
- itos (index-to-string): maps each unique integer ID back to its token/character.

Special tokens included at the start of every vocabulary:
- <PAD> (ID 0): padding token for making sequences the same length.
- <UNK> (ID 1): unknown token for characters not present in the vocabulary.
- <BOS> (ID 2): beginning-of-sequence token.
- <EOS> (ID 3): end-of-sequence token.
"""

import json
from pathlib import Path
import sys
from typing import Any, Dict, List, Optional

PAD_TOKEN = "<PAD>"
UNK_TOKEN = "<UNK>"
BOS_TOKEN = "<BOS>"
EOS_TOKEN = "<EOS>"

SPECIAL_TOKENS: List[str] = [PAD_TOKEN, UNK_TOKEN, BOS_TOKEN, EOS_TOKEN]


def extract_unique_characters(text: str) -> List[str]:
    """Extract all unique characters from text in deterministic sorted order.

    Args:
        text: Input text string.

    Returns:
        Sorted list of unique characters found in the text.

    Raises:
        ValueError: If text is empty.
    """
    if not text:
        raise ValueError("Cannot extract vocabulary from empty text.")

    return sorted(set(text))


def build_vocabulary(
    text: str,
    special_tokens: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Build a deterministic vocabulary dictionary from cleaned text.

    Special tokens are assigned the lowest IDs first, followed by all unique
    characters sorted by Unicode code point. This guarantees the exact same
    token-to-ID mapping every time the vocabulary is built from the same data.

    Args:
        text: Cleaned dataset text.
        special_tokens: Optional list of special tokens. Defaults to SPECIAL_TOKENS.

    Returns:
        A dictionary containing:
        - special_tokens: List of special tokens in order.
        - unique_characters: Sorted list of unique characters from the text.
        - vocab_size: Total number of tokens including special tokens.
        - stoi: Mapping from token string to integer ID.
        - itos: Mapping from integer ID to token string.
    """
    tokens_special = list(SPECIAL_TOKENS if special_tokens is None else special_tokens)
    unique_chars = extract_unique_characters(text)

    # Combine special tokens first, then sorted unique characters (no duplicates)
    all_tokens: List[str] = []
    seen = set()

    for token in tokens_special:
        if token not in seen:
            seen.add(token)
            all_tokens.append(token)

    for char in unique_chars:
        if char not in seen:
            seen.add(char)
            all_tokens.append(char)

    stoi: Dict[str, int] = {token: idx for idx, token in enumerate(all_tokens)}
    itos: Dict[int, str] = {idx: token for idx, token in enumerate(all_tokens)}

    return {
        "special_tokens": tokens_special,
        "unique_characters": unique_chars,
        "vocab_size": len(all_tokens),
        "stoi": stoi,
        "itos": itos,
    }


def get_vocab_size(vocab: Dict[str, Any]) -> int:
    """Return the total vocabulary size including special tokens.

    Args:
        vocab: Vocabulary dictionary.

    Returns:
        Integer number of entries in the vocabulary.
    """
    return len(vocab["stoi"])


def validate_vocabulary(vocab: Dict[str, Any]) -> None:
    """Validate internal consistency of a vocabulary dictionary.

    Checks:
    - Required keys exist.
    - All IDs are unique contiguous integers from 0 to vocab_size - 1.
    - stoi and itos are exact inverses of each other.
    - Required special tokens are present.

    Raises:
        ValueError: If any validation check fails.
    """
    required_keys = {"special_tokens", "unique_characters", "vocab_size", "stoi", "itos"}
    missing_keys = required_keys - set(vocab.keys())
    if missing_keys:
        raise ValueError(f"Vocabulary is missing required keys: {sorted(missing_keys)}")

    stoi: Dict[str, int] = vocab["stoi"]
    itos: Dict[int, str] = vocab["itos"]
    vocab_size: int = vocab["vocab_size"]

    if len(stoi) != len(itos) or len(stoi) != vocab_size:
        raise ValueError("Vocabulary sizes do not match between stoi, itos, and vocab_size.")

    expected_ids = set(range(vocab_size))
    actual_ids = set(stoi.values())
    if actual_ids != expected_ids:
        raise ValueError("Vocabulary IDs must be unique contiguous integers starting at 0.")

    for token, idx in stoi.items():
        if itos.get(idx) != token:
            raise ValueError(
                f"Inconsistent mapping for token {token!r} -> {idx}: "
                f"itos[{idx}] is {itos.get(idx)!r}."
            )

    for special in SPECIAL_TOKENS:
        if special not in stoi:
            raise ValueError(f"Missing required special token: {special}")


def save_vocabulary(vocab: Dict[str, Any], output_path: Path) -> None:
    """Save the vocabulary dictionary to a JSON file using UTF-8 encoding.

    Note: JSON object keys must be strings, so integer keys in ``itos`` are
    converted to string keys when writing and converted back to integers when loading.

    Args:
        vocab: Vocabulary dictionary created by build_vocabulary().
        output_path: Destination JSON file path (e.g., tokenizer/vocab.json).
    """
    validate_vocabulary(vocab)
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)

    serializable_vocab = {
        "special_tokens": vocab["special_tokens"],
        "unique_characters": vocab["unique_characters"],
        "vocab_size": vocab["vocab_size"],
        "stoi": vocab["stoi"],
        "itos": {str(idx): token for idx, token in vocab["itos"].items()},
    }

    with path.open("w", encoding="utf-8") as file:
        json.dump(serializable_vocab, file, ensure_ascii=False, indent=2)


def load_vocabulary(vocab_path: Path) -> Dict[str, Any]:
    """Load and validate a vocabulary dictionary from a JSON file.

    Args:
        vocab_path: Path to vocab.json.

    Returns:
        Validated vocabulary dictionary with integer keys in ``itos``.

    Raises:
        FileNotFoundError: If vocab.json does not exist.
        ValueError: If JSON content is invalid or fails consistency checks.
    """
    path = Path(vocab_path)
    if not path.exists() or not path.is_file():
        raise FileNotFoundError(f"Vocabulary file not found: {path}")

    with path.open("r", encoding="utf-8") as file:
        raw_vocab = json.load(file)

    try:
        stoi: Dict[str, int] = {str(token): int(idx) for token, idx in raw_vocab["stoi"].items()}
        itos: Dict[int, str] = {int(idx): str(token) for idx, token in raw_vocab["itos"].items()}
    except (KeyError, TypeError, ValueError) as exc:
        raise ValueError(f"Invalid vocabulary format in {path}: {exc}") from exc

    vocab: Dict[str, Any] = {
        "special_tokens": list(raw_vocab.get("special_tokens", [])),
        "unique_characters": list(raw_vocab.get("unique_characters", [])),
        "vocab_size": int(raw_vocab.get("vocab_size", len(stoi))),
        "stoi": stoi,
        "itos": itos,
    }

    validate_vocabulary(vocab)
    return vocab


def main() -> None:
    """Build vocabulary from cleaned.txt, save vocab.json, and verify reloading."""
    project_root = Path(__file__).resolve().parent.parent
    cleaned_path = project_root / "data" / "processed" / "cleaned.txt"
    vocab_path = project_root / "tokenizer" / "vocab.json"

    print("Starting ArvionLM Vocabulary Builder...")
    print(f"Cleaned dataset : {cleaned_path}")
    print(f"Vocabulary file : {vocab_path}")

    try:
        if not cleaned_path.exists():
            raise FileNotFoundError(
                f"Cleaned dataset not found: {cleaned_path}. "
                "Run `python preprocessing/preprocess.py` first."
            )

        cleaned_text = cleaned_path.read_text(encoding="utf-8")
        vocab = build_vocabulary(cleaned_text)
        save_vocabulary(vocab, vocab_path)

        # Reload and confirm IDs remain identical
        reloaded_vocab = load_vocabulary(vocab_path)
        if reloaded_vocab["stoi"] != vocab["stoi"] or reloaded_vocab["itos"] != vocab["itos"]:
            raise ValueError("Reloaded vocabulary does not match the saved vocabulary.")

        print("\n--- VOCABULARY SUMMARY ---")
        print(f"Unique characters                : {len(vocab['unique_characters']):,}")
        print(f"Special tokens                   : {vocab['special_tokens']}")
        print(f"Vocabulary size (with special)   : {get_vocab_size(vocab):,}")
        print("Save & reload consistency check  : PASS")
        print(f"\nSuccess! Vocabulary saved to: {vocab_path}")

    except (FileNotFoundError, ValueError, OSError, json.JSONDecodeError) as exc:
        print(f"\nError during vocabulary creation: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
