"""Character-level tokenizer, encoder, and decoder for ArvionLM (Arvion AI).

This module implements:
- Character-level tokenization (preserving spaces, punctuation, numbers, newlines, and Unicode)
- Encoding text into integer Token IDs using the vocabulary (with <UNK>, optional <BOS>/<EOS>)
- Decoding integer Token IDs back into readable text
- Saving and loading encoded dataset IDs as JSON
- End-to-end validation of the preprocessing -> tokenization -> vocabulary -> encode/decode pipeline
"""

import json
from pathlib import Path
import sys
from typing import Any, Dict, List

# Allow running this file both directly (`python tokenizer/tokenizer.py`)
# and as a module (`python -m tokenizer.tokenizer`).
if __package__ in (None, ""):
    _SCRIPT_DIR = str(Path(__file__).resolve().parent)
    _PROJECT_ROOT = str(Path(__file__).resolve().parent.parent)
    if _SCRIPT_DIR in sys.path:
        sys.path.remove(_SCRIPT_DIR)
    if _PROJECT_ROOT not in sys.path:
        sys.path.insert(0, _PROJECT_ROOT)

from preprocessing.preprocess import calculate_statistics, load_dataset, preprocess_text
from tokenizer.vocabulary import (
    BOS_TOKEN,
    EOS_TOKEN,
    PAD_TOKEN,
    SPECIAL_TOKENS,
    UNK_TOKEN,
    build_vocabulary,
    get_vocab_size,
    load_vocabulary,
    save_vocabulary,
)


def tokenize(text: str) -> List[str]:
    """Split input text into individual character tokens.

    Preserves spaces, punctuation, numbers, newlines, and all Unicode characters.

    Example:
        >>> tokenize("Python")
        ['P', 'y', 't', 'h', 'o', 'n']

    Args:
        text: Input string to tokenize.

    Returns:
        List of single-character strings.
    """
    return list(text)


def count_tokens(tokens: List[str]) -> int:
    """Return the total number of tokens in a token list.

    Args:
        tokens: List of token strings.

    Returns:
        Total token count as an integer.
    """
    return len(tokens)


def encode(
    text: str,
    stoi: Dict[str, int],
    add_bos: bool = False,
    add_eos: bool = False,
) -> List[int]:
    """Convert text into a list of integer Token IDs.

    Characters missing from ``stoi`` are mapped to the ``<UNK>`` token ID.

    Args:
        text: Input text string to encode.
        stoi: Character/token-to-ID mapping dictionary.
        add_bos: If True, prepend the ``<BOS>`` token ID.
        add_eos: If True, append the ``<EOS>`` token ID.

    Returns:
        List of integer Token IDs.

    Raises:
        KeyError: If ``<UNK>`` (or requested ``<BOS>``/``<EOS>``) is missing from stoi.
    """
    if UNK_TOKEN not in stoi:
        raise KeyError(f"Vocabulary is missing required unknown token: {UNK_TOKEN}")

    unk_id = stoi[UNK_TOKEN]
    tokens = tokenize(text)
    token_ids: List[int] = []

    if add_bos:
        if BOS_TOKEN not in stoi:
            raise KeyError(f"Vocabulary is missing required BOS token: {BOS_TOKEN}")
        token_ids.append(stoi[BOS_TOKEN])

    for token in tokens:
        token_ids.append(stoi.get(token, unk_id))

    if add_eos:
        if EOS_TOKEN not in stoi:
            raise KeyError(f"Vocabulary is missing required EOS token: {EOS_TOKEN}")
        token_ids.append(stoi[EOS_TOKEN])

    return token_ids


def decode(
    token_ids: List[int],
    itos: Dict[int, str],
    skip_special_tokens: bool = False,
) -> str:
    """Convert a list of integer Token IDs back into a text string.

    Args:
        token_ids: Sequence of integer Token IDs.
        itos: ID-to-character/token mapping dictionary.
        skip_special_tokens: If True, omit ``<PAD>``, ``<UNK>``, ``<BOS>``, and ``<EOS>``
            from the decoded string. Defaults to False so special tokens stay visible.

    Returns:
        Decoded text string.

    Raises:
        ValueError: If any token ID is not in ``itos``.
    """
    special_set = set(SPECIAL_TOKENS)
    decoded_tokens: List[str] = []

    for token_id in token_ids:
        if token_id not in itos:
            raise ValueError(
                f"Invalid token ID {token_id}. Valid IDs are 0 to {len(itos) - 1}."
            )
        token = itos[token_id]
        if skip_special_tokens and token in special_set:
            continue
        decoded_tokens.append(token)

    return "".join(decoded_tokens)


def save_encoded_dataset(token_ids: List[int], output_path: Path) -> None:
    """Save encoded Token IDs to a JSON file.

    Args:
        token_ids: List of integer Token IDs representing the dataset.
        output_path: Destination JSON file path (e.g., data/processed/encoded.json).
    """
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)

    with path.open("w", encoding="utf-8") as file:
        json.dump(token_ids, file)


def load_encoded_dataset(encoded_path: Path) -> List[int]:
    """Load encoded Token IDs from a JSON file.

    Args:
        encoded_path: Path to encoded.json.

    Returns:
        List of integer Token IDs.

    Raises:
        FileNotFoundError: If encoded.json does not exist.
        ValueError: If the loaded data is not a list of integers.
    """
    path = Path(encoded_path)
    if not path.exists() or not path.is_file():
        raise FileNotFoundError(f"Encoded dataset file not found: {path}")

    with path.open("r", encoding="utf-8") as file:
        data = json.load(file)

    if not isinstance(data, list) or not all(isinstance(item, int) for item in data):
        raise ValueError(f"Encoded dataset in {path} must be a JSON list of integers.")

    return data


def _verify_special_and_unknown_handling(vocab: Dict[str, Any]) -> bool:
    """Verify <UNK>, <BOS>, and <EOS> handling on a sample string."""
    stoi = vocab["stoi"]
    itos = vocab["itos"]

    # Choose a character guaranteed not to be in the vocabulary (e.g., 🚀)
    unknown_char = "🚀"
    while unknown_char in stoi:
        unknown_char += "✨"

    sample = f"Arvion{unknown_char}."
    encoded_sample = encode(sample, stoi, add_bos=True, add_eos=True)
    decoded_sample = decode(encoded_sample, itos, skip_special_tokens=False)

    expected_decoded = f"{BOS_TOKEN}Arvion{UNK_TOKEN}.{EOS_TOKEN}"
    return (
        encoded_sample[0] == stoi[BOS_TOKEN]
        and encoded_sample[-1] == stoi[EOS_TOKEN]
        and stoi[UNK_TOKEN] in encoded_sample
        and decoded_sample == expected_decoded
    )


def main() -> None:
    """Run tokenization, vocabulary creation/loading, encoding, decoding, and validation."""
    project_root = Path(__file__).resolve().parent.parent
    raw_path = project_root / "data" / "raw" / "input.txt"
    cleaned_path = project_root / "data" / "processed" / "cleaned.txt"
    vocab_path = project_root / "tokenizer" / "vocab.json"
    encoded_path = project_root / "data" / "processed" / "encoded.json"

    print("Starting ArvionLM Tokenization & Encoding Pipeline...")

    try:
        # 1. Load raw (read-only) and cleaned datasets for accurate reporting
        raw_text = load_dataset(raw_path)
        raw_stats = calculate_statistics(raw_text)
        _, duplicates_removed = preprocess_text(raw_text)

        if not cleaned_path.exists():
            raise FileNotFoundError(
                f"Cleaned dataset not found: {cleaned_path}. "
                "Run `python preprocessing/preprocess.py` first."
            )
        cleaned_text = load_dataset(cleaned_path)
        cleaned_stats = calculate_statistics(cleaned_text)

        # 2. Tokenize cleaned dataset
        tokens = tokenize(cleaned_text)
        total_tokens = count_tokens(tokens)

        # Example check from task description
        example_tokens = tokenize("Python")
        if example_tokens != ["P", "y", "t", "h", "o", "n"]:
            raise ValueError(f"Tokenization example failed: {example_tokens}")

        # 3. Build, save, and reload vocabulary
        vocab = build_vocabulary(cleaned_text)
        save_vocabulary(vocab, vocab_path)
        loaded_vocab = load_vocabulary(vocab_path)

        stoi = loaded_vocab["stoi"]
        itos = loaded_vocab["itos"]
        vocab_size = get_vocab_size(loaded_vocab)

        # 4. Encode entire cleaned dataset and save to data/processed/encoded.json
        encoded_ids = encode(cleaned_text, stoi, add_bos=False, add_eos=False)
        save_encoded_dataset(encoded_ids, encoded_path)

        # 5. Reload encoded IDs and validate range
        reloaded_ids = load_encoded_dataset(encoded_path)
        all_ids_valid = all(0 <= token_id < vocab_size for token_id in reloaded_ids)

        # 6. Decode back and check exact round-trip equality
        decoded_text = decode(reloaded_ids, itos, skip_special_tokens=False)
        round_trip_ok = decoded_text == cleaned_text

        # 7. Verify unknown character & BOS/EOS handling
        unknown_ok = _verify_special_and_unknown_handling(loaded_vocab)

        # Display all required metrics and verification results
        print("\n=== ARVIONLM INPUT PROCESSING SUMMARY ===")
        print(f"Original character count            : {raw_stats['total_characters']:,}")
        print(f"Cleaned character count             : {cleaned_stats['total_characters']:,}")
        print(f"Total words (cleaned)               : {cleaned_stats['total_words']:,}")
        print(f"Total tokens                        : {total_tokens:,}")
        print(f"Unique characters                   : {len(loaded_vocab['unique_characters']):,}")
        print(f"Vocabulary size (with special)      : {vocab_size:,}")
        print(f"Duplicate records removed           : {duplicates_removed:,}")
        print(f"\nTokenize('Python')                  : {example_tokens}")
        print(f"First 20 tokens                     : {tokens[:20]}")
        print(f"First 50 tokens                     : {tokens[:50]}")
        print(f"First 20 Token IDs                  : {reloaded_ids[:20]}")

        print("\n--- Decoded text preview (first 200 chars) ---")
        print(decoded_text[:200])
        print("----------------------------------------------")

        print("\n=== VALIDATION CHECKS ===")
        print(f"Unique vocabulary IDs               : {'PASS' if len(set(stoi.values())) == vocab_size else 'FAIL'}")
        print(f"All Token IDs in valid range        : {'PASS' if all_ids_valid else 'FAIL'}")
        print(f"Unknown char / BOS / EOS handling   : {'PASS' if unknown_ok else 'FAIL'}")
        print(f"Saved vocabulary reload check       : {'PASS' if loaded_vocab['stoi'] == vocab['stoi'] else 'FAIL'}")
        print(f"Round-trip validation (exact match) : {'PASS' if round_trip_ok else 'FAIL'}")
        print(f"\nSpecial token IDs                   : "
              f"{PAD_TOKEN}={stoi[PAD_TOKEN]}, {UNK_TOKEN}={stoi[UNK_TOKEN]}, "
              f"{BOS_TOKEN}={stoi[BOS_TOKEN]}, {EOS_TOKEN}={stoi[EOS_TOKEN]}")
        print(f"Saved vocabulary                    : {vocab_path}")
        print(f"Saved encoded dataset               : {encoded_path}")

        if not (all_ids_valid and unknown_ok and round_trip_ok):
            sys.exit(1)

    except (FileNotFoundError, KeyError, ValueError, OSError, json.JSONDecodeError) as exc:
        print(f"\nError during tokenization pipeline: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
