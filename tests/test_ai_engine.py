"""
SmartAttend AI - AI Engine Unit Tests (Phase 5).
Validates computer vision components, ArcFace embeddings, liveness detection, and tracking.
"""

import numpy as np
import pytest
from ai_engine.config.ai_config import get_ai_config
from ai_engine.detection.face_detector import FaceDetector, DetectedFace
from ai_engine.anti_spoofing.liveness_detector import LivenessDetector
from ai_engine.recognition.embedding_generator import EmbeddingGenerator
from ai_engine.tracking.face_tracker import FaceTracker
from ai_engine.evaluation.evaluate_models import generate_realistic_test_face


def test_face_detector_synthetic_face():
    """Validates face detector finds synthetic generated faces with bounding box and landmarks."""
    config = get_ai_config()
    detector = FaceDetector(config)
    img = generate_realistic_test_face(seed=42)

    faces = detector.detect_faces(img)
    assert len(faces) >= 1
    face = faces[0]
    assert face.bbox[2] > 0 and face.bbox[3] > 0
    assert face.quality.is_acceptable is True
    assert face.distance_cm > 0


def test_liveness_detector_real_vs_spoof():
    """Validates liveness detector scores natural gradients higher than uniform/printed texture."""
    config = get_ai_config()
    detector = LivenessDetector(config)

    # Real face with natural skin gradients
    real_face = generate_realistic_test_face(seed=99)
    real_res = detector.verify_liveness(real_face)
    assert real_res.is_live is True
    assert real_res.liveness_score >= config.liveness_score_threshold

    # Spoof face: flat, low-contrast, simulated photo
    flat_spoof = np.full((112, 112, 3), 128, dtype=np.uint8)
    spoof_res = detector.verify_liveness(flat_spoof)
    assert spoof_res.is_live is False


def test_embedding_generator_and_similarity():
    """Validates ArcFace embedding generation produces 512-d unit-normalized vector."""
    gen = EmbeddingGenerator()
    face1 = generate_realistic_test_face(seed=10)
    face2 = generate_realistic_test_face(seed=10)  # Same identity
    diff_face = generate_realistic_test_face(seed=99)  # Different identity

    emb1 = gen.generate_embedding(face1)
    emb2 = gen.generate_embedding(face2)
    emb_diff = gen.generate_embedding(diff_face)

    # Unit norm assertion
    assert emb1.shape == (512,)
    assert np.isclose(np.linalg.norm(emb1), 1.0, atol=1e-3)

    # Cosine similarities
    sim_same = float(np.dot(emb1, emb2) / (np.linalg.norm(emb1) * np.linalg.norm(emb2)))
    sim_diff = float(np.dot(emb1, emb_diff) / (np.linalg.norm(emb1) * np.linalg.norm(emb_diff)))

    assert sim_same > 0.95
    assert sim_same > sim_diff


def test_face_tracker_iou_matching():
    """Validates multi-frame face tracking maintains identity across consecutive frames."""
    config = get_ai_config()
    detector = FaceDetector(config)
    tracker = FaceTracker(config)
    img = generate_realistic_test_face(seed=42)

    faces_1 = detector.detect_faces(img)
    assert len(faces_1) >= 1
    
    tracked_1 = tracker.update(faces_1)
    assert len(tracked_1) >= 1
    first_id = tracked_1[0].track_id

    # Frame 2: Same face detection in consecutive frame
    faces_2 = detector.detect_faces(img)
    tracked_2 = tracker.update(faces_2)
    assert len(tracked_2) >= 1
    assert tracked_2[0].track_id == first_id  # Track ID maintained!
