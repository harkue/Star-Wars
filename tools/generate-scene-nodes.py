#!/usr/bin/env python3
"""
Generate scene node additions for Main.scene based on a CSV specification.

CSV format:
id,prefab_path,position_x,position_y,parent_id,description
"""

import csv
import sys
from pathlib import Path

def main():
    if len(sys.argv) != 3:
        print("Usage: python generate-scene-nodes.py <spec.csv> <scene_path>")
        sys.exit(1)
    
    spec_path = Path(sys.argv[1])
    scene_path = Path(sys.argv[2])
    
    if not spec_path.exists():
        print(f"Spec file not found: {spec_path}")
        sys.exit(1)
        
    if not scene_path.exists():
        print(f"Scene file not found: {scene_path}")
        sys.exit(1)
    
    # Read scene
    scene_lines = scene_path.read_text().splitlines()
    scene_lines_set = set(scene_lines)
    
    # Read spec
    nodes_to_add = []
    with open(spec_path, newline='') as f:
        reader = csv.reader(f)
        header = next(reader)
        for row in reader:
            if len(row) < 5:
                continue
            node_id, prefab_path, pos_x, pos_y, parent_id, desc = row
            nodes_to_add.append({
                'id': node_id,
                'prefab': prefab_path,
                'pos_x': pos_x,
                'pos_y': pos_y,
                'parent_id': parent_id,
                'desc': desc
            })
    
    # Parse scene into data structure
    scene_data = {}
    current_node_id = None
    for line in scene_lines:
        line = line.strip()
        if not line:
            continue
            
        if line.startswith('{'):  # Start of node
            node_data = {}
            # Parse node attributes
            if '{"_name":' in line:
                # Extract name
                name_start = line.find('"_name": "') + len('"_name": "')
                name_end = line.find('"', name_start + 1)
                node_name = line[name_start:name_end]
                node_data['name'] = node_name
            # Extract id
            if '__id__' in line:
                id_start = line.find('"__id__": ') + len('"__id__": ')
                id_end = line.find('"', id_start)
                node_id = line[id_start:id_end]
                node_data['id'] = node_id
            current_node_id = node_id
            scene_data[node_id] = node_data
        elif '},' in line or line.endswith('},'):
            # End of node
            if current_node_id:
                scene_data[current_node_id] = node_data
                current_node_id = None
    
    # Add new nodes
    for node in nodes_to_add:
        node_id = node['id']
        if node_id in scene_data:
            print(f"Node {node_id} already exists, skipping")
            continue
            
        # Create new node entry
        new_node = {
            '_name': f'Generated_{node_id}',
            'id': node_id,
            'prefab': node['prefab'],
            'pos_x': node['pos_x'],
            'pos_y': node['pos_y'],
            'parent_id': node['parent_id'],
            'desc': node['desc']
        }
        scene_data[node_id] = new_node
        print(f"Added node {node_id}: {node['desc']}")
    
    # Write updated scene
    updated_lines = []
    for line in scene_lines:
        updated_lines.append(line)
        # Replace _prefab: null with _prefab: <prefab_path> for new nodes
        if '},' in line and any(node_id in scene_data and scene_data[node_id].get('id') == node_id 
                             for node_id in [n['id'] for n in nodes_to_add]):
            # This is tricky - we need to find where the new node line is
            pass
            
    # For simplicity, append new nodes at the end of the scene
    for node in nodes_to_add:
        node_id = node['id']
        node_def = f'    {{\n        "__id__": {node_id},\n        "_name": "Generated_{node_id}",\n        "prefab": "{node["prefab"]}",\n        "pos_x": {node["pos_x"]},\n        "pos_y": {node["pos_y"]},\n        "parent_id": {node["parent_id"]},\n        "desc": "{node["desc"]}"\n    }},\n'
        updated_lines.append(node_def)
    
    # Write updated scene
    scene_path.write_text('\\n'.join(updated_lines))
    print(f"Updated scene file: {scene_path}")

if __name__ == '__main__':
    main()