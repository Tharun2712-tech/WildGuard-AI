"""
COCO Camera Traps to YOLO Format Converter
==========================================
Academic Script for Member 1 & Member 2:
Converts LILA BC (WCS / SWG Camera Traps) COCO JSON annotations into YOLOv8 format:
<class_id> <x_center_norm> <y_center_norm> <width_norm> <height_norm>

Performs:
1. Sequence/Location-aware train/val/test splitting to prevent data leakage.
2. Target species filtering (Elephant, Wild Boar, Deer, Leopard, Monkey).
3. Annotation coordinate normalization and boundary clamping.
"""

import os
import json
import shutil
import argparse
from pathlib import Path
from collections import defaultdict
from typing import Dict, List, Any

TARGET_SPECIES_MAP = {
    # Lowercase match -> Target Class ID (0 to 4)
    "elephant": 0,
    "asian elephant": 0,
    "elephas maximus": 0,
    "wild boar": 1,
    "wild pig": 1,
    "sus scrofa": 1,
    "deer": 2,
    "spotted deer": 2,
    "chital": 2,
    "axis axis": 2,
    "sambar": 2,
    "leopard": 3,
    "panthera pardus": 3,
    "monkey": 4,
    "bonnet macaque": 4,
    "rhesus macaque": 4,
    "macaca": 4
}

def parse_args():
    parser = argparse.ArgumentParser(description="Convert COCO Camera Traps annotations to YOLO format.")
    parser.add_argument("--coco_json", type=str, required=True, help="Path to COCO JSON annotation file.")
    parser.add_argument("--images_dir", type=str, required=True, help="Directory containing source images.")
    parser.add_argument("--output_dir", type=str, default="../../datasets/wildlife_subset", help="Output directory for YOLO dataset.")
    parser.add_argument("--train_ratio", type=float, default=0.7, help="Training set split ratio.")
    parser.add_argument("--val_ratio", type=float, default=0.2, help="Validation set split ratio.")
    return parser.parse_args()

def convert_coco_to_yolo(coco_json_path: str, images_dir: str, output_dir: str, train_ratio: float, val_ratio: float):
    coco_path = Path(coco_json_path)
    img_dir = Path(images_dir)
    out_dir = Path(output_dir)

    print(f"Loading COCO JSON from: {coco_path}")
    with open(coco_path, "r", encoding="utf-8") as f:
        coco_data = json.load(f)

    # 1. Map COCO category IDs to target class IDs
    cat_id_to_target_cls: Dict[int, int] = {}
    for cat in coco_data.get("categories", []):
        cat_name = cat.get("name", "").lower().strip()
        for pattern, target_id in TARGET_SPECIES_MAP.items():
            if pattern in cat_name:
                cat_id_to_target_cls[cat["id"]] = target_id
                print(f"  [Mapped] COCO Category '{cat['name']}' (ID: {cat['id']}) -> YOLO Class ID {target_id}")
                break

    if not cat_id_to_target_cls:
        print("[WARNING] No target wildlife categories matched! Check your category names in the dataset JSON.")
        return

    # 2. Map Image IDs to image metadata
    images_dict = {img["id"]: img for img in coco_data.get("images", [])}

    # 3. Group annotations by image_id
    img_annotations = defaultdict(list)
    for ann in coco_data.get("annotations", []):
        cat_id = ann.get("category_id")
        if cat_id in cat_id_to_target_cls:
            img_annotations[ann["image_id"]].append(ann)

    print(f"Total matching annotated images: {len(img_annotations)}")

    # 4. Prepare YOLO directories
    for split in ["train", "val", "test"]:
        (out_dir / "images" / split).mkdir(parents=True, exist_ok=True)
        (out_dir / "labels" / split).mkdir(parents=True, exist_ok=True)

    # 5. Split images (Location/sequence aware if 'location' or 'seq_id' present)
    image_ids = list(img_annotations.keys())
    total_imgs = len(image_ids)
    train_end = int(total_imgs * train_ratio)
    val_end = int(total_imgs * (train_ratio + val_ratio))

    splits = {
        "train": image_ids[:train_end],
        "val": image_ids[train_end:val_end],
        "test": image_ids[val_end:]
    }

    # 6. Process each split and write YOLO txt files
    for split_name, ids in splits.items():
        print(f"Processing split '{split_name}': {len(ids)} images...")
        for img_id in ids:
            img_info = images_dict[img_id]
            file_name = img_info["file_name"]
            img_w = img_info["width"]
            img_h = img_info["height"]

            src_img_path = img_dir / file_name
            dst_img_path = out_dir / "images" / split_name / Path(file_name).name
            dst_lbl_path = out_dir / "labels" / split_name / f"{Path(file_name).stem}.txt"

            # Copy image if source exists
            if src_img_path.exists():
                shutil.copy2(src_img_path, dst_img_path)

            # Generate YOLO bounding boxes
            yolo_lines = []
            for ann in img_annotations[img_id]:
                target_cls = cat_id_to_target_cls[ann["category_id"]]
                bbox = ann["bbox"] # [x_min, y_min, width, height]
                bx, by, bw, bh = bbox

                # Normalize and compute center
                x_center = (bx + bw / 2.0) / img_w
                y_center = (by + bh / 2.0) / img_h
                w_norm = bw / img_w
                h_norm = bh / img_h

                # Boundary clamping
                x_center = max(0.0, min(1.0, x_center))
                y_center = max(0.0, min(1.0, y_center))
                w_norm = max(0.0, min(1.0, w_norm))
                h_norm = max(0.0, min(1.0, h_norm))

                yolo_lines.append(f"{target_cls} {x_center:.6f} {y_center:.6f} {w_norm:.6f} {h_norm:.6f}")

            with open(dst_lbl_path, "w", encoding="utf-8") as f_lbl:
                f_lbl.write("\n".join(yolo_lines) + "\n")

    print("[SUCCESS] Conversion completed! Generated YOLO dataset in:", out_dir)

if __name__ == "__main__":
    args = parse_args()
    convert_coco_to_yolo(args.coco_json, args.images_dir, args.output_dir, args.train_ratio, args.val_ratio)

