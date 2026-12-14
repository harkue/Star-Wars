// UI component mapping to Cocos prefabs
// Format: { webId: { cocosId: 'prefabPath', description: 'description' } }

export const UI_COMPONENT_MAPPING = {
  // Boss UI
  'boss-bar': {
    'cocosId': 'resources/ui/ui_boss_bar_01',
    'description': 'Boss health bar at top of screen'
  },
  'boss-name': {
    'cocosId': 'resources/ui/ui_boss_name_01',
    'description': 'Boss name label'
  },
  'boss-bar-fill': {
    'cocosId': 'resources/ui/ui_boss_bar_fill_01',
    'description': 'Boss health bar fill'
  },
  
  // Target UI (for escort/defense)
  'target-bar': {
    'cocosId': 'resources/ui/ui_target_bar_01',
    'description': 'Target unit health bar (escort/defense)'
  },
  'target-bar-fill': {
    'cocosId': 'resources/ui/ui_target_bar_fill_01',
    'description': 'Target unit health bar fill'
  },
  'target-name': {
    'cocosId': 'resources/ui/ui_target_name_01',
    'description': 'Target unit name label'
  },
  
  // Low HP Vignette (red flash)
  'low-hp-vignette': {
    'cocosId': 'resources/ui/ui_low_hp_vignette_01',
    'description': 'Red vignette that appears when health <= 25%'
  },
  
  // Decoy UI (B3 feature)
  'decoy-template': {
    'cocosId': 'resources/prefabs/decoyTemplate',
    'description': 'Decoy node template (V5.0 B3)'
  },
  
  // Shipyard Formation UI (B2 feature)
  'shipyard-formation-slots': {
    'cocesId': 'resources/prefabs/shipyardFormationSlot',
    'description': 'Shipyard formation slot nodes (left/center/right)'
  },
  
  // General UI
  'hp-bar': {
    'cocosId': 'resources/ui/ui_hpbar_default_01',
    'description': 'Player HP bar'
  },
  'shield-bar': {
    'cocosId': 'resources/ui/ui_shieldbar_default_01',
    'description': 'Player shield bar'
  },
  'skill-button': {
    'cocosId': 'resources/ui/ui_skill_button_01',
    'description': 'Skill button UI element'
  },
  'tutorial-overlay': {
    'cocosId': 'resources/ui/ui_tutorial_overlay_01',
    'description': 'Tutorial overlay panel'
  },
  'quit-confirm': {
    'cocosId': 'resources/ui/ui_quit_confirm_01',
    'description': 'Quit confirmation dialog'
  }
};

export type UIComponentSpec = {
  webId: string;
  cocosId: string;
  description: string;
};

export type UIComponentSpecList = Array<UIComponentSpec>;