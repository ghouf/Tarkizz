"""Translate local YOLO results into room-level counts."""


COCO_ARMS = ((5, 9), (6, 10))  # Shoulder and wrist indices for each side.


class Detector:
    def __init__(self, weights, confidence, seating_area, pose_hands):
        from ultralytics import YOLO

        self.model = YOLO(str(weights))
        if self.model.task not in {"detect", "pose"}:
            raise ValueError("use a YOLO object detection or pose model")
        self.person_labels = [index for index, name in self.model.names.items()
                              if name.casefold() == "person"]
        if not self.person_labels:
            raise ValueError("the supplied model must have a 'person' class")
        if pose_hands and self.model.task != "pose":
            raise ValueError("--pose-hands requires a COCO-format YOLO pose model")
        self.confidence = confidence
        self.seating_area = seating_area
        self.pose_hands = pose_hands

    def count(self, frame):
        result = self.model.predict(frame, conf=self.confidence, classes=self.person_labels,
                                    verbose=False, save=False)[0]
        people = [index for index, box in enumerate(result.boxes.xyxyn.tolist())
                  if self.in_seating_area(box)]
        if not self.pose_hands:
            return len(people), None
        if not people:
            return 0, 0
        poses = result.keypoints.data.tolist() if result.keypoints is not None else []
        if len(poses) != len(result.boxes):
            return len(people), None
        states = [self.has_raised_hand(poses[index]) for index in people]
        return len(people), None if None in states else sum(states)

    def in_seating_area(self, box):
        if self.seating_area is None:
            return True
        left, top, right, bottom = self.seating_area
        x1, y1, x2, y2 = box
        return left <= (x1 + x2) / 2 <= right and top <= (y1 + y2) / 2 <= bottom

    def has_raised_hand(self, pose):
        if len(pose) != 17 or len(pose[0]) != 3:
            return None
        visible_arms = 0
        for shoulder, wrist in COCO_ARMS:
            _, shoulder_y, shoulder_confidence = pose[shoulder]
            _, wrist_y, wrist_confidence = pose[wrist]
            if min(shoulder_confidence, wrist_confidence) >= self.confidence:
                visible_arms += 1
                if wrist_y < shoulder_y:
                    return True
        return False if visible_arms == len(COCO_ARMS) else None
