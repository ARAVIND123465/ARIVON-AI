"""Token Embedding Layer and Embedding Matrix for ArvionLM (Arvion AI).

This module implements a reusable PyTorch ``TokenEmbedding`` layer that maps
integer Token IDs into dense, learnable vectors (embeddings).

Pipeline position:
    Raw Text -> Preprocessed Text -> Token IDs -> [TokenEmbedding] -> Vectors

Note:
    This file implements ONLY the Token Embedding Layer and its verification demo.
    Positional encoding, attention, Transformer blocks, and training come later.
"""

from pathlib import Path
import sys
from typing import Dict, List

import torch
import torch.nn as nn

from tokenizer.tokenizer import load_encoded_dataset
from tokenizer.vocabulary import get_vocab_size, load_vocabulary


class TokenEmbedding(nn.Module):
    """Learnable token embedding table mapping Token IDs to dense vectors.

    Internally holds a weight matrix of shape ``(vocab_size, embedding_dim)``.
    Each row ``i`` is the embedding vector for Token ID ``i``.

    Args:
        vocab_size: Total number of tokens in the vocabulary (including special tokens).
        embedding_dim: Size (number of numbers) of each token's embedding vector.
    """

    def __init__(self, vocab_size: int, embedding_dim: int) -> None:
        super().__init__()

        if not isinstance(vocab_size, int) or vocab_size <= 0:
            raise ValueError(f"vocab_size must be a positive integer, got {vocab_size!r}.")
        if not isinstance(embedding_dim, int) or embedding_dim <= 0:
            raise ValueError(f"embedding_dim must be a positive integer, got {embedding_dim!r}.")

        self.vocab_size = vocab_size
        self.embedding_dim = embedding_dim

        # Create the learnable lookup table of shape (vocab_size, embedding_dim)
        self.embedding = nn.Embedding(
            num_embeddings=vocab_size,
            embedding_dim=embedding_dim,
        )

        # Initialize weights with a small normal distribution (mean=0.0, std=0.02),
        # which is standard practice for GPT-style language models.
        nn.init.normal_(self.embedding.weight, mean=0.0, std=0.02)

    def forward(self, token_ids: torch.Tensor) -> torch.Tensor:
        """Convert integer Token IDs into embedding vectors.

        Supports:
            - Single sequence: shape ``(seq_len,)`` -> output ``(seq_len, embedding_dim)``
            - Batch of sequences: shape ``(batch_size, seq_len)`` -> output ``(batch_size, seq_len, embedding_dim)``

        Args:
            token_ids: Tensor of integer Token IDs with dtype ``torch.long``.

        Returns:
            Tensor of embedding vectors on the same device as the model weights.

        Raises:
            TypeError: If ``token_ids`` is not a ``torch.Tensor`` or not ``torch.long``.
            ValueError: If tensor shape is not 1D/2D, empty, or contains out-of-range IDs.
        """
        if not isinstance(token_ids, torch.Tensor):
            raise TypeError(f"token_ids must be a torch.Tensor, got {type(token_ids).__name__}.")

        if token_ids.dtype != torch.long:
            raise TypeError(
                f"token_ids must have dtype torch.long, got {token_ids.dtype}. "
                "Convert with tensor.to(torch.long)."
            )

        if token_ids.dim() not in (1, 2):
            raise ValueError(
                f"token_ids must be 1D (seq_len,) or 2D (batch_size, seq_len), "
                f"got shape {tuple(token_ids.shape)}."
            )

        if token_ids.numel() == 0:
            raise ValueError("token_ids tensor cannot be empty.")

        min_id = int(token_ids.min().item())
        max_id = int(token_ids.max().item())
        if min_id < 0 or max_id >= self.vocab_size:
            raise ValueError(
                f"Token ID out of range: found min={min_id}, max={max_id}. "
                f"Valid Token IDs must be between 0 and {self.vocab_size - 1}."
            )

        return self.embedding(token_ids)

    def get_embedding_matrix(self) -> torch.Tensor:
        """Return the learnable embedding matrix tensor of shape ``(vocab_size, embedding_dim)``."""
        return self.embedding.weight

    def count_parameters(self) -> int:
        """Return the total number of trainable parameters in this embedding layer."""
        return sum(p.numel() for p in self.parameters() if p.requires_grad)


# ---------------------------------------------------------------------------
# Helper & Validation Functions (kept separate from reusable model class)
# ---------------------------------------------------------------------------

def get_device() -> torch.device:
    """Select Apple Silicon MPS if available, otherwise fall back to CPU."""
    if torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def calculate_weight_memory_bytes(model: TokenEmbedding) -> int:
    """Calculate memory consumed by embedding weights in bytes."""
    return sum(p.numel() * p.element_size() for p in model.parameters())


def _format_bytes(num_bytes: int) -> str:
    """Format a byte count cleanly for terminal display."""
    if num_bytes < 1024:
        return f"{num_bytes:,} bytes"
    return f"{num_bytes:,} bytes ({num_bytes / 1024:.2f} KB)"


def _run_validation_checks(
    model: TokenEmbedding,
    sample_ids: List[int],
    device: torch.device,
) -> Dict[str, bool]:
    """Run lightweight verification checks on the TokenEmbedding layer."""
    vocab_size = model.vocab_size
    embedding_dim = model.embedding_dim
    matrix = model.get_embedding_matrix()

    # Snapshot weights before lookups to verify lookup never modifies weights
    weights_before = matrix.detach().clone()

    # 1. Matrix shape check
    matrix_shape_ok = tuple(matrix.shape) == (vocab_size, embedding_dim)

    # 2. Single-sequence lookup check
    single_tensor = torch.tensor(sample_ids, dtype=torch.long, device=device)
    single_out = model(single_tensor)
    single_shape_ok = tuple(single_out.shape) == (len(sample_ids), embedding_dim)

    # 3. Repeated token test (same ID must return exact identical vector)
    repeated_id = sample_ids[0]
    repeated_tensor = torch.tensor([repeated_id, repeated_id, repeated_id], dtype=torch.long, device=device)
    repeated_out = model(repeated_tensor)
    repeated_ok = bool(
        torch.equal(repeated_out[0], repeated_out[1])
        and torch.equal(repeated_out[1], repeated_out[2])
    )

    # 4. Sequence order preservation test
    reversed_tensor = torch.tensor(list(reversed(sample_ids)), dtype=torch.long, device=device)
    reversed_out = model(reversed_tensor)
    order_ok = bool(torch.equal(single_out[0], reversed_out[-1]) and torch.equal(single_out[-1], reversed_out[0]))

    # 5. Batched input shape check: (2, seq_len) -> (2, seq_len, embedding_dim)
    batch_tensor = torch.tensor([sample_ids, list(reversed(sample_ids))], dtype=torch.long, device=device)
    batch_out = model(batch_tensor)
    batch_shape_ok = tuple(batch_out.shape) == (2, len(sample_ids), embedding_dim)

    # 6. Invalid Token ID handling test (negative & >= vocab_size)
    invalid_ok = False
    try:
        model(torch.tensor([-1], dtype=torch.long, device=device))
    except ValueError:
        try:
            model(torch.tensor([vocab_size], dtype=torch.long, device=device))
        except ValueError:
            invalid_ok = True

    # 7. Trainable weights check
    trainable_ok = bool(matrix.requires_grad)

    # 8. Parameter count check (manual formula vs PyTorch count)
    expected_params = vocab_size * embedding_dim
    pytorch_params = model.count_parameters()
    param_count_ok = expected_params == pytorch_params

    # 9. Finite output values check
    finite_ok = bool(torch.isfinite(single_out).all().item() and torch.isfinite(batch_out).all().item())

    # 10. Weight integrity check (lookup must not alter learned weights)
    weights_after = model.get_embedding_matrix().detach()
    weight_integrity_ok = bool(torch.equal(weights_before, weights_after))

    return {
        "matrix_shape": matrix_shape_ok,
        "repeated_token": repeated_ok,
        "sequence_order": order_ok,
        "single_shape": single_shape_ok,
        "batch_shape": batch_shape_ok,
        "invalid_id": invalid_ok,
        "trainable": trainable_ok,
        "param_count": param_count_ok,
        "finite_values": finite_ok,
        "weight_integrity": weight_integrity_ok,
    }


def main() -> None:
    """Load vocabulary and encoded sample, demonstrate embedding lookup, and verify."""
    project_root = Path(__file__).resolve().parent.parent
    vocab_path = project_root / "tokenizer" / "vocab.json"
    encoded_path = project_root / "data" / "processed" / "encoded.json"

    embedding_dim = 64
    sample_length = 5

    try:
        if not vocab_path.exists():
            raise FileNotFoundError(
                f"Vocabulary file not found: {vocab_path}. "
                "Run `python tokenizer/vocabulary.py` first."
            )
        if not encoded_path.exists():
            raise FileNotFoundError(
                f"Encoded dataset not found: {encoded_path}. "
                "Run `python tokenizer/tokenizer.py` first."
            )

        # Load actual vocabulary size from existing project files (never hardcoded)
        vocab = load_vocabulary(vocab_path)
        vocab_size = get_vocab_size(vocab)

        # Load only a small slice of Token IDs (no personal text displayed)
        encoded_ids = load_encoded_dataset(encoded_path)
        if len(encoded_ids) < sample_length:
            raise ValueError(
                f"Encoded dataset has only {len(encoded_ids)} tokens; need at least {sample_length}."
            )
        sample_ids = encoded_ids[:sample_length]

        # Select device (MPS on Apple Silicon when available, otherwise CPU)
        device = get_device()

        # Reproducible initialization for the verification demo
        torch.manual_seed(42)

        model = TokenEmbedding(vocab_size=vocab_size, embedding_dim=embedding_dim).to(device)

        # Perform single-sequence and batched embedding lookups
        single_input = torch.tensor(sample_ids, dtype=torch.long, device=device)
        single_output = model(single_input)

        batch_input = torch.tensor([sample_ids, list(reversed(sample_ids))], dtype=torch.long, device=device)
        batch_output = model(batch_input)

        # Parameter and memory calculations
        manual_params = vocab_size * embedding_dim
        trainable_params = model.count_parameters()
        memory_bytes = calculate_weight_memory_bytes(model)

        # Run verification checks
        checks = _run_validation_checks(model, sample_ids, device)
        all_passed = all(checks.values())

        def status(ok: bool) -> str:
            return "PASSED" if ok else "FAILED"

        first_vector_preview = [round(v, 5) for v in single_output[0, :10].detach().cpu().tolist()]

        print("========================================")
        print("       ARVIONLM EMBEDDING LAYER")
        print("========================================")
        print("")
        print(f"Vocabulary Size        : {vocab_size:,}")
        print(f"Embedding Dimension    : {embedding_dim}")
        print(f"Embedding Matrix Shape : {tuple(model.get_embedding_matrix().shape)}")
        print(f"Trainable Parameters   : {trainable_params:,} (formula: {manual_params:,})")
        print(f"Weight Memory Usage    : {_format_bytes(memory_bytes)}")
        print(f"Device                 : {device.type.upper()}")
        print(f"Single Input Shape     : {tuple(single_input.shape)}")
        print(f"Single Output Shape    : {tuple(single_output.shape)}")
        print(f"Batch Input Shape      : {tuple(batch_input.shape)}")
        print(f"Batch Output Shape     : {tuple(batch_output.shape)}")
        print("")
        print("Sample Token IDs:")
        print(sample_ids)
        print("")
        print("Sample Embedding Vector (first 10 values of token 0):")
        print(first_vector_preview)
        print("")
        print(f"Matrix Shape Test      : {status(checks['matrix_shape'])}")
        print(f"Repeated Token Test    : {status(checks['repeated_token'])}")
        print(f"Sequence Order Test    : {status(checks['sequence_order'])}")
        print(f"Single Shape Test      : {status(checks['single_shape'])}")
        print(f"Batch Shape Test       : {status(checks['batch_shape'])}")
        print(f"Invalid Token ID Test  : {status(checks['invalid_id'])}")
        print(f"Trainable Weight Test  : {status(checks['trainable'])}")
        print(f"Parameter Count Test   : {status(checks['param_count'])}")
        print(f"Finite Values Test     : {status(checks['finite_values'])}")
        print(f"Weight Integrity Test  : {status(checks['weight_integrity'])}")
        print("")
        print("========================================")
        if all_passed:
            print("Embedding Layer Successfully Implemented")
        else:
            print("One or more validation checks FAILED")
        print("========================================")

        if not all_passed:
            sys.exit(1)

    except (FileNotFoundError, TypeError, ValueError, OSError) as exc:
        print(f"\nError in embedding layer: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
