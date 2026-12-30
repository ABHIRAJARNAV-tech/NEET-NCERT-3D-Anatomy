// Strict NCERT Class 11 & 12 Biology / NEET-UG Relevance Filter & Chapter Metadata
// Only real Z-Anatomy / BodyParts3D structures matching these exact syllabus rules
// are shown in the 3D viewport, sidebar, and search of this repository.

const SKELETAL_INCLUDE = name => {
  if (/^(Frontal bone|Parietal bone\.[lr]|Temporal bone\.[lr]|Occipital bone|Sphenoid bone|Ethmoid bone|Maxilla\.[lr]|Zygomatic bone\.[lr]|Nasal bone\.[lr]|Lacrimal bone\.[lr]|Palatine bone\.[lr]|Inferior nasal concha bone\.[lr]|Vomer|Mandible|Hyoid bone)$/.test(name)) return true;
  if (/^(Malleus|Incus|Stapes)\.[lr]$/.test(name)) return true;
  if (/^(Atlas \(C1\)|Axis \(C2\)|Vertebra C[3-7]|Vertebra T\d+|Vertebra L[1-5]|Sacrum|Coccyx)$/.test(name)) return true;
  if (/^(Manubrium of sternum|Body of sternum|Xiphoid process)$/.test(name)) return true;
  if (/^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib\.[lr]$/.test(name)) return true;
  if (/^Costal cartilage of .+ rib\.[lr]$/.test(name)) return true;
  if (/^(Clavicle|Scapula|Humerus|Radius|Ulna|Hip bone|Femur|Patella|Tibia|Fibula)\.[lr]$/.test(name)) return true;
  if (/^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone\.[lr]$/.test(name)) return true;
  if (/metacarpal bone\.[lr]$/.test(name)) return true;
  if (/phalanx of .+ finger of hand\.[lr]$/.test(name)) return true;
  if (/^(Talus|Calcaneus|Navicular bone|Cuboid bone|Medial cuneiform bone|Intermediate cuneiform bone|Lateral cuneiform bone)\.[lr]$/.test(name)) return true;
  if (/metatarsal bone\.[lr]$/.test(name)) return true;
  if (/phalanx of .+ finger of foot\.[lr]$/.test(name)) return true;
  // NCERT Ch. 16 Teeth (2123/2123) & Ch. 17 Larynx Cartilages
  if (/^(Upper|Lower) (medial incisor|lateral incisor|canine|first premolar|second premolar|first molar tooth|second molar tooth)\.[lr]$/.test(name)) return true;
  if (/^(Thyroid cartilage|Cricoid cartilage|Arytenoid cartilage\.[lr]|Corniculate cartilage\.[lr])$/.test(name)) return true;
  return false;
};

const JOINTS_INCLUDE = name => (
  name === 'Pubic symphysis' ||
  /^Intervertebral disc /.test(name) ||
  /^Articular capsule of (glenohumeral|hip|elbow|knee|sternoclavicular|temporomandibular) joint\.[lr]$/.test(name) ||
  /^(Acetabular labrum|Anterior cruciate ligament|Posterior cruciate ligament|Medial meniscus|Lateral meniscus)\.[lr]$/.test(name) ||
  /^(Palmar|Dorsal) carpometacarpal ligaments\.[lr]$/.test(name)
);

const MUSCULAR_INCLUDE = name => (
  name === 'Diaphragm' ||
  /^(External|Internal) intercostal muscles\.[lr]$/.test(name) ||
  /^(Long|Short) head of biceps brachii\.[lr]$/.test(name) ||
  /^(Long|Lateral|Medial) head of triceps brachii\.[lr]$/.test(name) ||
  /^(Acromial|Clavicular|Scapular spinal) part of deltoid muscle\.[lr]$/.test(name) ||
  /^(Clavicular|Sternocostal) head of pectoralis major muscle\.[lr]$/.test(name) ||
  /^(Latissimus dorsi|Rectus abdominis|Sternocleidomastoid|Gluteus maximus|Rectus femoris|Vastus lateralis|Vastus medialis|Vastus intermedius|Sartorius|Semitendinosus|Semimembranosus|Soleus|Tibialis anterior) muscle\.[lr]$/.test(name) ||
  /^(Long|Short) head of biceps femoris\.[lr]$/.test(name) ||
  /^(Medial|Lateral) head of gastrocnemius\.[lr]$/.test(name)
);

const CARDIOVASCULAR_INCLUDE = name => (
  /^(Right atrium|Left atrium|Right ventricle|Left ventricle|Ascending aorta|Thoracic aorta|Abdominal aorta|Superior vena cava|Pulmonary trunk|Left pulmonary artery|Right pulmonary artery|Left superior pulmonary vein|Left inferior pulmonary vein|Right superior pulmonary vein|Right inferior pulmonary vein|Hepatic portal vein|Hepatic veins|Left renal artery|Right renal artery|Left renal vein|Right renal vein|Left coronary artery|Right coronary artery|Coronary sinus|Brachiocephalic trunk|Left common carotid artery|Right common carotid artery|Left subclavian artery|Right subclavian artery|Left subclavian vein|Right subclavian vein)$/.test(name) ||
  /^(Inferior vena cava \((abdominal|thoracic) part\))$/.test(name) ||
  /^(Anterior|Left|Right) semilunar leaflet of pulmonary valve$/.test(name) ||
  /^(Posterior leaflet of left atrioventricular valve|Inferior leaflet of right atrioventricular valve|Septal leaflet of right atrioventricular valve|Left coronary leaflet)$/.test(name) ||
  /^(Brachial|Radial|Ulnar|Femoral|Popliteal) artery\.[lr]$/.test(name) ||
  /^(Internal|External) jugular vein\.[lr]$/.test(name)
);

const LYMPHATIC_INCLUDE = name => (
  /^(Spleen|Left lobe of thymus|Right lobe of thymus|Palatine tonsil\.[lr])$/.test(name)
);

const BRAIN_MESH_RULE = (
  /(gyrus|gyri|sulcus|sulci|Lat_Fis-|White matter of telencephalon)/i
);

const BRAIN_NAMED_RULE = (
  /^(Cuneus|Precuneus|Occipital pole|Temporal pole|Temporal plane|Superior parietal lobule|Insula|Anterior quadrangular lobule|Posterior quadrangular lobule|Superior semilunar lobule|Inferior semilunar lobule|Gracile lobule|Biventral lobule|Tonsil of cerebellum|Flocculus|Peduncle of flocculus|Superior cerebellar peduncle|Lingula of cerebellum|Central lobule|Wing of central lobule|Culmen|Declive|Folium of vermis|Tuber of vermis|Uvula of vermis|Nodule of vermis|Amygdaloid body|Fornix|Hippocampal commissure|Anterior commissure|Posterior commissure|Septum pellucidum|Mamillary body|Habenula|Caudate nucleus|Putamen|Globus pallidus|Lentiform nucleus|Red nucleus|Superior colliculus|Inferior colliculus|Base of peduncle|Interpeduncular fossa|Aqueduct of midbrain|Lateral geniculate body|Medial geniculate body|Optic tract|Lateral ventricle|Third ventricle|Fourth ventricle|Olive|Pyramid of medulla oblongata)\b/i
);

const NERVOUS_INCLUDE = rawName => {
  const name = rawName.trim();
  return (
    /^(Corpus callosum|Hypothalamus|Anterior horn of spinal cord|Posterior horn of spinal cord|White matter of spinal cord)$/.test(name) ||
    /^(Thalamus|Hippocampus|Midbrain|Pons|Medulla oblongata|Choroid plexus)\.[lr]$/.test(name) ||
    /^(Cornea|Sclera|Iris|Lens|Retina|Vitreous body|Optic nerve \(II\)|Optic chiasm)\.[lr]$/.test(name) ||
    /^(Tympanic membrane|Auditory tube|Cochlea|Vestibule|Vestibulocochlear nerve \(VIII\))\.[lr]$/.test(name) ||
    /^(Olfactory nerve \(I\)|Vagus nerve \(X\)|Sciatic nerve|Femoral nerve|Median nerve|Radial nerve|Ulnar nerve)\.[lr]$/.test(name) ||
    BRAIN_MESH_RULE.test(name) ||
    BRAIN_NAMED_RULE.test(name)
  );
};

const VISCERAL_INCLUDE = name => (
  /^(Trachea|Left main bronchus|Right main bronchus|Superior lobe of right lung|Middle lobe of right lung|Inferior lobe of right lung|Superior lobe of left lung|Inferior lobe of left lung|Epiglottis|Pleura|Nasopharynx|Oropharynx|Laryngopharynx)$/.test(name) ||
  /^(Tongue|Oesophagus|Stomach|Duodenum|Jejunum|Ascending colon|Transverse colon|Descending colon|Sigmoid colon|Vermiform appendix|Liver|Gallbladder|Bile duct|Pancreas|Pancreatic duct)$/.test(name) ||
  /^(Parotid|Submandibular|Sublingual) gland\.[lr]$/.test(name) ||
  /^(Kidney|Renal pelvis|Ureter)\.[lr]$/.test(name) ||
  /^(Urinary bladder|Urethra)$/.test(name) ||
  /^(Adenohypophysis|Neurohypophysis|Pineal gland|Thyroid gland)$/.test(name) ||
  /^(Superior parathyroid gland|Inferior parathyroid gland|Suprarenal gland)\.[lr]$/.test(name) ||
  /^(Testis|Epididymis|Ductus deferens|Seminal gland|Ejaculatory duct)\.[lr]$/.test(name) ||
  /^(Prostate|Corpus cavernosum of penis|Corpus spongiosum of penis|Glans penis)$/.test(name)
);

export const SYSTEM_ALLOW_RULES = {
  skeletal: SKELETAL_INCLUDE,
  joints: JOINTS_INCLUDE,
  muscular: MUSCULAR_INCLUDE,
  cardiovascular: CARDIOVASCULAR_INCLUDE,
  lymphatic: LYMPHATIC_INCLUDE,
  nervous: NERVOUS_INCLUDE,
  visceral: VISCERAL_INCLUDE
};

export function isNeetRelevantPart(systemId, partId) {
  if (!partId) return false;
  if (systemId && SYSTEM_ALLOW_RULES[systemId]) {
    return SYSTEM_ALLOW_RULES[systemId](partId);
  }
  return Object.values(SYSTEM_ALLOW_RULES).some(fn => fn(partId));
}

// Concise NCERT Class 11 / 12 Biology chapter & NEET high-yield cards for non-skeletal organs
export function getNeetChapterInfo(partId, systemId) {
  if (!partId) return null;

  if (systemId === 'joints' || /Intervertebral disc|Pubic symphysis|Articular capsule|cruciate|meniscus|carpometacarpal/.test(partId)) {
    const isPivot = /atlas|axis/i.test(partId);
    const isBall = /glenohumeral|hip|acetabular/i.test(partId);
    const isHinge = /elbow|knee|cruciate|meniscus/i.test(partId);
    const isSaddle = /carpometacarpal/i.test(partId);
    const isCart = /Pubic symphysis|Intervertebral disc/i.test(partId);
    return {
      division: 'Class 11 · Ch. 20 (Locomotion)',
      group: isCart ? 'Cartilaginous Joint (Slightly Movable)' : 'Synovial Joint (Freely Movable)',
      count: 'Joint',
      joint: isBall ? 'Ball & Socket Joint' : isHinge ? 'Hinge Joint' : isSaddle ? 'Saddle Joint' : isPivot ? 'Pivot Joint' : isCart ? 'Cartilaginous Joint' : 'Synovial Joint',
      note: isCart
        ? 'HIGH-YIELD: Pubic symphysis & intervertebral discs contain white fibrous cartilage permitting limited movement.'
        : isBall
          ? 'HIGH-YIELD: NCERT Ball & Socket examples — Shoulder (humerus + glenoid) & Hip (femur + acetabulum).'
          : isHinge
            ? 'HIGH-YIELD: NCERT Hinge Joint examples — Knee & Elbow joints (uniaxial flexion/extension).'
            : isSaddle
              ? 'SUPER HIGH-YIELD: Between carpal (Trapezium) & 1st metacarpal of thumb.'
              : 'Contains synovial fluid inside a fibrous articular capsule reducing friction.'
    };
  }

  if (systemId === 'lymphatic') {
    const isThymus = /thymus/i.test(partId);
    const isSpleen = /spleen/i.test(partId);
    return {
      division: 'Class 12 · Ch. 8 (Human Health)',
      group: isThymus ? 'Primary Lymphoid Organ' : 'Secondary Lymphoid Organ',
      count: isThymus ? '1 (bilobed)' : isSpleen ? '1' : 'Paired',
      joint: 'Immunity / Lymphoid Tissue',
      note: isThymus
        ? 'HIGH-YIELD: Site of T-lymphocyte maturation; secretes THYMOSIN; degenerates with age.'
        : isSpleen
          ? 'HIGH-YIELD: Large bean-shaped reservoir of erythrocytes ("graveyard of RBCs") trapping blood-borne microbes.'
          : 'Secondary lymphoid organ (MALT) initiating immune responses.'
    };
  }

  if (/Diaphragm|intercostal/.test(partId)) {
    return {
      division: 'Class 11 · Ch. 17 (Breathing)',
      group: 'Respiratory Muscle',
      count: /Diaphragm/.test(partId) ? '1 dome sheet' : 'Paired',
      joint: 'Inspiration / Expiration Mechanism',
      note: 'HIGH-YIELD: Contraction of diaphragm (antero-posterior) & external intercostals (dorso-ventral) increases thoracic volume → inspiration.'
    };
  }

  if (systemId === 'muscular') {
    return {
      division: 'Class 11 · Ch. 20 (Locomotion)',
      group: 'Skeletal (Striated / Voluntary) Muscle',
      count: 'Paired muscle',
      joint: 'Sliding Filament Theory (Actin + Myosin)',
      note: 'Multinucleated striated voluntary muscle showing alternating light (I-band/Actin) and dark (A-band/Myosin) bands.'
    };
  }

  if (systemId === 'cardiovascular') {
    const isValve = /leaflet/i.test(partId);
    const isPortal = /Hepatic portal/i.test(partId);
    const isChamber = /(atrium|ventricle)/i.test(partId);
    return {
      division: 'Class 11 · Ch. 18 (Circulation)',
      group: isValve ? 'Heart Valve' : isChamber ? 'Heart Chamber' : 'Major Blood Vessel',
      count: isChamber ? '1 of 4 chambers' : 'Systemic / Pulmonary',
      joint: 'Double Circulation',
      note: isPortal
        ? 'HIGH-YIELD: Carries nutrient-rich blood from digestive tract to liver BEFORE systemic circulation.'
        : /atrioventricular/.test(partId)
          ? 'HIGH-YIELD: Right AV = Tricuspid valve (3 flaps); Left AV = Bicuspid / Mitral valve (2 flaps).'
          : /semilunar|coronary leaflet/.test(partId)
            ? 'HIGH-YIELD: Prevents backflow into ventricles; closure produces the "DUB" second heart sound!'
            : 'Part of human 4-chambered double-circulation cardiovascular system.'
    };
  }

  if (/(Cornea|Sclera|Iris|Lens|Retina|Vitreous|Optic)/.test(partId)) {
    return {
      division: 'Class 11 · Ch. 21 (Neural Control — Eye)',
      group: 'Human Eye Anatomy',
      count: 'Paired',
      joint: 'Sensory Organ (Vision)',
      note: /Retina/.test(partId)
        ? 'HIGH-YIELD: Inner layer with Rods (scotopic, rhodopsin) & Cones (photopic, color). Fovea has only cones; Blind spot has none.'
        : /Lens/.test(partId)
          ? 'Transparent crystalline lens held in place by suspensory ligaments attached to ciliary body.'
          : 'Key NCERT Class 11 eye layer/structure for image refraction & transmission.'
    };
  }

  if (/(Tympanic|Auditory tube|Cochlea|Vestibule|Vestibulocochlear)/.test(partId)) {
    return {
      division: 'Class 11 · Ch. 21 (Neural Control — Ear)',
      group: 'Human Ear (Hearing & Equilibrium)',
      count: 'Paired',
      joint: 'Sensory Organ (Ear)',
      note: /Cochlea/.test(partId)
        ? 'HIGH-YIELD: Coiled hearing portion containing Organ of Corti with sensory hair cells resting on Basilar membrane!'
        : /Auditory tube/.test(partId)
          ? 'HIGH-YIELD: Eustachian tube connects middle ear cavity with pharynx to equalize pressure on either side of eardrum.'
          : /Vestibule/.test(partId)
            ? 'HIGH-YIELD: Vestibular apparatus (otolith organ + semicircular canals) maintains dynamic & static body balance.'
            : 'Key NCERT Class 11 auditory structure.'
    };
  }

  if (systemId === 'nervous') {
    const isHypo = /Hypothalamus/i.test(partId);
    const isCC = /Corpus callosum/i.test(partId);
    const isMed = /Medulla oblongata|Olive|Pyramid of medulla/i.test(partId);
    const isPons = /^Pons\./i.test(partId);
    const isCerebellum = /(cerebell|vermis|quadrangular lobule|semilunar lobule|gracile lobule|biventral lobule|flocculus|central lobule|culmen|declive)/i.test(partId);
    const isMidbrain = /(midbrain|colliculus|base of peduncle|interpeduncular|red nucleus)/i.test(partId);
    const isLimbic = /(amygdaloid|hippocamp|fornix|cingulate|mamillary|septum pellucidum)/i.test(partId);
    const isVentricle = /ventricle|aqueduct/i.test(partId);
    const isCortex = /(gyrus|gyri|sulcus|sulci|Lat_Fis-|cuneus|precuneus|pole|temporal plane|parietal lobule|insula|telencephalon)/i.test(partId);

    const group = isHypo || isCC || isCortex || isLimbic
      ? isLimbic ? 'Forebrain — Limbic System' : 'Forebrain — Cerebrum'
      : isMidbrain
        ? 'Midbrain (Corpora Quadrigemina)'
        : isCerebellum
          ? 'Hindbrain — Cerebellum'
          : isPons
            ? 'Hindbrain — Pons'
            : isMed
              ? 'Hindbrain — Medulla Oblongata'
              : isVentricle
                ? 'Brain Ventricle / CSF'
                : 'Central / Peripheral NS';

    const note = isHypo
      ? 'SUPER HIGH-YIELD: Controls body temperature, urge for eating/drinking, and secretes neurohormones regulating the pituitary!'
      : isCC
        ? 'HIGH-YIELD: Tract of myelinated nerve fibres connecting left & right cerebral hemispheres.'
        : isMed
          ? 'HIGH-YIELD: Contains centres controlling respiration, cardiovascular reflexes, and gastric secretions.'
          : isCerebellum
            ? 'HIGH-YIELD: Convoluted hindbrain structure providing surface for extra neurons; maintains posture, balance & precision movement.'
            : isPons
              ? 'HIGH-YIELD: Fibre tracts interconnecting different brain regions and housing the pneumotaxic respiratory centre.'
              : isMidbrain
                ? 'HIGH-YIELD: Dorsal portion has four round swellings (corpora quadrigemina) relaying visual & auditory reflexes.'
                : isLimbic
                  ? 'HIGH-YIELD: Inner cerebral hemispheres + amygdala + hippocampus regulating emotion, motivation & memory.'
                  : isCortex
                    ? 'HIGH-YIELD: Folded outer cerebral cortex (grey matter) containing motor, sensory & association areas.'
                    : 'NCERT Class 11 Neural Control & Coordination structure.';

    return {
      division: 'Class 11 · Ch. 21 (Neural Control)',
      group,
      count: 'Brain / Neural structure',
      joint: 'Signal Conduction & Coordination',
      note
    };
  }

  if (/(Trachea|bronchus|lung|Epiglottis|Pleura|pharynx)/i.test(partId)) {
    return {
      division: 'Class 11 · Ch. 17 (Breathing)',
      group: 'Respiratory System',
      count: /lung/i.test(partId) ? 'Right: 3 lobes, Left: 2 lobes' : 'Airway',
      joint: 'Gas Exchange',
      note: /Epiglottis/.test(partId)
        ? 'HIGH-YIELD: Thin elastic cartilaginous flap covering glottis during swallowing to prevent food entering larynx.'
        : /Trachea/.test(partId)
          ? 'HIGH-YIELD: Straight tube dividing at T5 vertebra into right & left primary bronchi; supported by C-shaped cartilaginous rings.'
          : 'Part of human conducting/exchange respiratory zone.'
    };
  }

  if (/(Kidney|Renal|Ureter|Urinary bladder|Urethra)/i.test(partId)) {
    return {
      division: 'Class 11 · Ch. 19 (Excretory Products)',
      group: 'Human Excretory System',
      count: /Kidney|Ureter|Renal/.test(partId) ? 'Paired' : '1',
      joint: 'Osmoregulation & Urine Formation',
      note: /Kidney/.test(partId)
        ? 'HIGH-YIELD: Situated between T12 & L3 vertebrae; each kidney contains ~1 million nephrons (cortical & juxtamedullary).'
        : 'Key excretory organ carrying/storing urine (micturition reflex).'
    };
  }

  if (/(Adenohypophysis|Neurohypophysis|Pineal|Thyroid|parathyroid|Suprarenal)/i.test(partId)) {
    return {
      division: 'Class 11 · Ch. 22 (Chemical Coordination)',
      group: 'Endocrine Gland',
      count: /parathyroid|Suprarenal/.test(partId) ? 'Paired' : '1',
      joint: 'Hormone Secretion',
      note: /Adenohypophysis/.test(partId)
        ? 'HIGH-YIELD: Anterior pituitary (GH, PRL, TSH, ACTH, LH, FSH) + Pars intermedia (MSH).'
        : /Neurohypophysis/.test(partId)
          ? 'HIGH-YIELD: Posterior pituitary stores & releases OXYTOCIN & VASOPRESSIN (ADH) synthesized in hypothalamus!'
          : /Pineal/.test(partId)
            ? 'HIGH-YIELD: Secretes MELATONIN regulating 24-hour diurnal circadian rhythm.'
            : /Suprarenal/.test(partId)
              ? 'HIGH-YIELD: Adrenal cortex (cortisol, aldosterone, androgens) & medulla (adrenaline / noradrenaline).'
              : 'HIGH-YIELD: Endocrine gland in NCERT Class 11 Ch. 22.'
    };
  }

  if (/(Testis|Epididymis|Ductus deferens|Seminal gland|Prostate|Ejaculatory|penis)/i.test(partId)) {
    return {
      division: 'Class 12 · Ch. 3 (Human Reproduction)',
      group: 'Male Reproductive System',
      count: /Prostate|penis/.test(partId) ? '1' : 'Paired',
      joint: 'Gametogenesis & Transport',
      note: /Testis/.test(partId)
        ? 'HIGH-YIELD: Houses seminiferous tubules (Spermatogonia + Sertoli cells) & Leydig cells (Androgens / Testosterone).'
        : /Seminal|Prostate/.test(partId)
          ? 'HIGH-YIELD: Accessory gland contributing fructose, calcium & enzymes to seminal plasma.'
          : 'NCERT Class 12 Human Reproduction structure.'
    };
  }

  if (systemId === 'visceral') {
    return {
      division: 'Class 11 · Ch. 16 (Digestion & Absorption)',
      group: 'Alimentary Canal / Digestive Gland',
      count: /gland\./.test(partId) ? 'Paired' : '1',
      joint: 'Digestion & Absorption',
      note: /Liver/.test(partId)
        ? 'HIGH-YIELD: Largest gland in the human body (~1.2–1.5 kg); structural & functional units are hepatic lobules (Glisson’s capsule).'
        : /Pancreas/.test(partId)
          ? 'HIGH-YIELD: Compound (heterocrine) gland — exocrine (pancreatic juice) + endocrine (Islets of Langerhans: Insulin & Glucagon).'
          : /Vermiform appendix/.test(partId)
            ? 'HIGH-YIELD: Narrow finger-like vestigial tubular projection arising from the caecum.'
            : 'Key NCERT Class 11 digestive organ.'
    };
  }

  return null;
}

export const NEET_VIEW_MODES = [
  { id: 'skeletal', label: 'Skeleton (206)', systems: ['skeletal'] },
  { id: 'joints', label: 'Joints', systems: ['skeletal', 'joints'] },
  { id: 'muscular', label: 'Major Muscles', systems: ['skeletal', 'muscular'] },
  { id: 'cardiovascular', label: 'Heart & Vessels', systems: ['cardiovascular'] },
  { id: 'lymphatic', label: 'Lymphoid Organs', systems: ['lymphatic'] },
  { id: 'nervous', label: 'Brain, Eye & Ear', systems: ['nervous'] },
  { id: 'visceral', label: 'Organs (Dig/Resp/Excr)', systems: ['visceral'] },
  { id: 'all', label: 'All NEET Systems', systems: ['skeletal', 'joints', 'muscular', 'cardiovascular', 'lymphatic', 'nervous', 'visceral'] }
];
