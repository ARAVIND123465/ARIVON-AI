"""Data preprocessing pipeline for ArvionLM (Arvion AI).

This module prepares raw text data for language model training by:
1. Loading the raw UTF-8 dataset safely.
2. Normalizing Unicode characters (NFC) while preserving all scripts (e.g., English, Tamil).
3. Cleaning unnecessary whitespace and normalizing line endings while keeping
   paragraph boundaries, code indentation, and Q&A structure intact.
4. Removing duplicate complete records while preserving order and distinct answers.
5. Reporting before-and-after dataset statistics.
6. Saving the cleaned dataset to data/processed/cleaned.txt without modifying raw data.
"""

from pathlib import Path
import re
import sys
from typing import Dict, List, Tuple
import unicodedata


def load_dataset(file_path: Path) -> str:
    """Read the entire raw dataset from disk using UTF-8 encoding.

    Args:
        file_path: Path to the input text file.

    Returns:
        The original, unmodified text content of the dataset.

    Raises:
        FileNotFoundError: If the file does not exist or is not a regular file.
        ValueError: If the file is empty or contains only whitespace.
        UnicodeDecodeError: If the file cannot be decoded as UTF-8.
    """
    path = Path(file_path)

    if not path.exists() or not path.is_file():
        raise FileNotFoundError(f"Dataset file not found: {path}")

    text = path.read_text(encoding="utf-8")

    if not text or not text.strip():
        raise ValueError(f"Dataset file is empty: {path}")

    return text


def normalize_unicode(text: str) -> str:
    """Apply NFC Unicode normalization while preserving all languages and symbols.

    NFC (Normalization Form Canonical Composition) combines characters and their
    accent marks into a single standard representation. This ensures identical-looking
    characters in English, Tamil, and other scripts are encoded consistently.

    Args:
        text: Input text string.

    Returns:
        Unicode-normalized text string.
    """
    return unicodedata.normalize("NFC", text)


def clean_whitespace(text: str) -> str:
    """Clean unnecessary whitespace while preserving meaningful text structure.

    Operations performed:
    - Normalize Windows (\\r\\n) and old Mac (\\r) line endings to Unix (\\n).
    - Strip trailing spaces/tabs from every line.
    - Convert whitespace-only lines (e.g., lines with a single space) to empty lines.
    - Preserve leading indentation on non-empty lines (important for code snippets).
    - Collapse multiple consecutive spaces inside a line into a single space.
    - Collapse three or more consecutive newlines into two newlines (blank line separator).
    - Remove extra blank lines at the very beginning and end of the dataset.

    Args:
        text: Input text string.

    Returns:
        Whitespace-cleaned text string.
    """
    # Normalize all line endings to '\n'
    text = text.replace("\r\n", "\n").replace("\r", "\n")

    cleaned_lines: List[str] = []
    for line in text.split("\n"):
        # Remove trailing spaces or tabs at the end of the line
        stripped_right = line.rstrip(" \t")

        # Turn whitespace-only lines into truly empty lines
        if stripped_right == "":
            cleaned_lines.append("")
            continue

        # Separate leading indentation from the line content to preserve code indentation
        match = re.match(r"^([ \t]*)(.*)$", stripped_right)
        if match:
            indent, content = match.group(1), match.group(2)
            # Collapse 2+ consecutive spaces inside content into a single space
            normalized_content = re.sub(r" {2,}", " ", content)
            cleaned_lines.append(f"{indent}{normalized_content}")
        else:
            cleaned_lines.append(stripped_right)

    cleaned_text = "\n".join(cleaned_lines)

    # Collapse 3 or more consecutive newlines into exactly 2 (one blank line)
    cleaned_text = re.sub(r"\n{3,}", "\n\n", cleaned_text)

    # Trim leading/trailing blank lines while preserving indentation on the first line
    cleaned_text = cleaned_text.strip("\n")

    return cleaned_text


def _split_records(text: str) -> List[str]:
    """Split text into complete records separated by one or more blank lines.

    In data/raw/input.txt, records are structured as blocks separated by blank lines:
    - Question-and-answer pairs
    - Dated entries ([YYYY-MM-DD | category] + question + answer)
    - Section/paragraph blocks (## Heading + text)

    Args:
        text: Input text string.

    Returns:
        A list of non-empty record strings in their original order.
    """
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    raw_records = re.split(r"\n[ \t]*\n+", normalized)
    return [record.strip("\n") for record in raw_records if record.strip()]


def remove_duplicates(text: str) -> Tuple[str, int]:
    """Remove duplicate complete records while preserving the original order.

    Only exact duplicate full records are removed. Repeated words or sentences
    inside different records, and identical questions with different answers,
    are preserved.

    Args:
        text: Cleaned text string containing records separated by blank lines.

    Returns:
        A tuple containing:
        - Deduplicated text with records separated by a single blank line.
        - The number of duplicate records removed.
    """
    records = _split_records(text)
    seen_records = set()
    unique_records: List[str] = []
    duplicates_removed = 0

    for record in records:
        if record in seen_records:
            duplicates_removed += 1
        else:
            seen_records.add(record)
            unique_records.append(record)

    return "\n\n".join(unique_records), duplicates_removed


def calculate_statistics(text: str) -> Dict[str, int]:
    """Calculate summary statistics for a text dataset.

    Args:
        text: Dataset text string.

    Returns:
        A dictionary containing:
        - total_characters: Total number of characters (including spaces and newlines).
        - total_words: Total number of whitespace-separated words.
        - total_lines: Total number of lines.
        - unique_characters: Count of distinct characters in the text.
        - record_count: Number of non-empty blank-line-separated records.
        - file_size_bytes: Size of the text when encoded in UTF-8 bytes.
    """
    return {
        "total_characters": len(text),
        "total_words": len(text.split()),
        "total_lines": len(text.splitlines()) if text else 0,
        "unique_characters": len(set(text)),
        "record_count": len(_split_records(text)) if text.strip() else 0,
        "file_size_bytes": len(text.encode("utf-8")),
    }


def preprocess_text(text: str) -> Tuple[str, int]:
    """Run the full preprocessing pipeline on raw dataset text.

    Pipeline stages:
    1. Unicode normalization (NFC)
    2. Whitespace and line-ending cleanup
    3. Record-level duplicate removal

    Args:
        text: Raw dataset text string.

    Returns:
        A tuple containing:
        - Fully preprocessed text string.
        - Number of duplicate records removed.
    """
    normalized_text = normalize_unicode(text)
    cleaned_text = clean_whitespace(normalized_text)
    deduplicated_text, duplicates_removed = remove_duplicates(cleaned_text)
    return deduplicated_text, duplicates_removed


def save_processed_dataset(text: str, output_path: Path) -> None:
    """Save the preprocessed dataset to disk safely.

    Automatically creates parent directories if they do not exist.
    Uses UTF-8 encoding and Unix newline characters (\\n).

    Args:
        text: Preprocessed text string to save.
        output_path: Destination file path.

    Raises:
        ValueError: If output_path points to the raw input file.
        OSError: If the directory or file cannot be written.
    """
    path = Path(output_path)

    # Safety guard: never overwrite the original raw dataset
    project_root = Path(__file__).resolve().parent.parent
    raw_input_path = (project_root / "data" / "raw" / "input.txt").resolve()
    if path.resolve() == raw_input_path:
        raise ValueError("Refusing to overwrite the original raw dataset input.txt.")

    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="\n") as file:
        file.write(text)


def _print_statistics(label: str, stats: Dict[str, int]) -> None:
    """Print dataset statistics in a clean, readable format."""
    print(f"\n--- {label} ---")
    print(f"Total characters  : {stats['total_characters']:,}")
    print(f"Total words       : {stats['total_words']:,}")
    print(f"Total lines       : {stats['total_lines']:,}")
    print(f"Unique characters : {stats['unique_characters']:,}")
    print(f"Record count      : {stats['record_count']:,}")
    print(f"Size (bytes)      : {stats['file_size_bytes']:,}")


def main() -> None:
    """Execute the complete ArvionLM data preprocessing pipeline."""
    # Resolve paths reliably relative to the project root (ArvionLM/)
    project_root = Path(__file__).resolve().parent.parent
    input_path = project_root / "data" / "raw" / "input.txt"
    output_path = project_root / "data" / "processed" / "cleaned.txt"

    print("Starting ArvionLM Data Preprocessing Pipeline...")
    print(f"Input file  : {input_path}")
    print(f"Output file : {output_path}")

    try:
        # Step 1: Load raw dataset
        raw_text = load_dataset(input_path)
        before_stats = calculate_statistics(raw_text)

        # Step 2: Run preprocessing pipeline
        cleaned_text, duplicates_removed = preprocess_text(raw_text)
        after_stats = calculate_statistics(cleaned_text)

        # Step 3: Save processed dataset
        save_processed_dataset(cleaned_text, output_path)

        # Step 4: Display results
        _print_statistics("BEFORE PREPROCESSING (Raw Dataset)", before_stats)
        _print_statistics("AFTER PREPROCESSING (Cleaned Dataset)", after_stats)

        print(f"\nDuplicate records removed: {duplicates_removed:,}")
        print("\n--- First 200 characters of cleaned text ---")
        print(cleaned_text[:200])
        print("--------------------------------------------")
        print(f"\nSuccess! Cleaned dataset saved to: {output_path}")

    except (FileNotFoundError, ValueError, UnicodeDecodeError, OSError) as exc:
        print(f"\nError during preprocessing: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
