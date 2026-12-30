# NEET / NCERT 3D Human Anatomy Atlas

A **strictly syllabus-filtered** 3D human anatomy atlas containing **only the 553 bones, joints, muscles, heart chambers & major vessels, lymphoid organs, brain/eye/ear structures, and visceral/endocrine/reproductive organs relevant to NCERT Class 11 & 12 Biology and NEET-UG** — built on real medical-scan meshes from [`nqwrc/3d-anatomy`](https://github.com/nqwrc/3d-anatomy) and [Z-Anatomy](https://www.z-anatomy.com/) / BodyParts3D.

Live (GitHub Pages): <https://abhirajarnav-tech.github.io/NEET-NCERT-3D-Anatomy/>

## What Is Included (553 of 2,827 raw Z-Anatomy structures)

| System | Kept | NCERT / NEET Chapters |
| --- | ---: | --- |
| **Bones & Cartilages (`skeletal`)** | **262** | Class 11 Ch. 20 (206 bones: Skull 29, Spine 26, Ribs & Sternum 25 + costal cartilages, Pectoral/Upper 64, Pelvic/Lower 62) + Ch. 16 Teeth + Ch. 17 Larynx |
| **Joints (`joints`)** | **50** | Class 11 Ch. 20 (Pubic symphysis, IV discs, Shoulder/Hip/Elbow/Knee/TMJ/Sternoclavicular capsules, ACL/PCL/Menisci, Thumb CMC Saddle) |
| **Major Muscles (`muscular`)** | **59** | Class 11 Ch. 17 (Diaphragm, Ext/Int intercostals) & Ch. 20 (Biceps/Triceps, Deltoid, Pec major, Quadriceps, Hamstrings, Gastrocnemius, Soleus, Gluteus max) |
| **Heart & Vessels (`cardiovascular`)** | **54** | Class 11 Ch. 18 (4 chambers, AV/semilunar valves, Aorta, SVC/IVC, Pulmonary trunk/arteries/veins, Hepatic portal vein, Coronary/Carotid/Subclavian/Renal) |
| **Lymphoid Organs (`lymphatic`)** | **5** | Class 12 Ch. 8 (Spleen, Thymus L/R lobes, Palatine tonsils) |
| **Brain, Eye & Ear (`nervous`)** | **57** | Class 11 Ch. 21 (Corpus callosum, Thalamus, Hypothalamus, Midbrain, Pons, Medulla, Spinal cord, Cornea/Iris/Lens/Retina/Optic N, Cochlea/Vestibule/Eustachian, Vagus/Sciatic) |
| **Organs (`visceral`)** | **66** | Class 11 Ch. 16 (Digestive), Ch. 17 (Respiratory), Ch. 19 (Excretory), Ch. 22 (Pituitary, Pineal, Thyroid, Parathyroid, Adrenal), Class 12 Ch. 3 (Male Reproductive) |

All **2,274 non-NCERT sub-parts** (obscure fasciae, bursae, segmental bronchi, micro-vessels, sinus cells, and Latin-only deep nuclei) are pruned from `public/data/systems.json`, `public/data/definitions.json`, and hidden at load time inside `src/viewer/loadModel.js`.

## Key Features
- **NCERT Color-Coding**: Skull (29), Ribs & Vertebral Column (true/false/floating/costal cartilages/C/T/L/sacrum/coccyx), Upper Limb & Pectoral Girdle, Lower Limb & Pelvic Girdle, plus **Separate Skull Bones** explode slider (`0–100%`).
- **Undo & Redo** (`Ctrl+Z` / `Ctrl+Y`) across visibility, colors, skull explode, selection, and groups.
- **Multi-Part Grouping** (`Multi-Select` toggle or `Shift+Click`) saved in `localStorage`.
- **24 Curated NCERT Movements & Reflexes**: *Yes Movement (Atlanto-occipital)*, *No Movement (Atlanto-axial Pivot)*, *Patellar Knee-Jerk (L2–L4)*, *Achilles Ankle-Jerk*, *Biceps / Triceps*, *Withdrawal & Crossed-Extensor Reflexes*, *Startle / Sneeze / Cough*, *Breathing (Ribcage)*, *Walk*, *Run*, and synovial/cartilaginous joint demos.
- **Per-Part NCERT Chapter Cards** tagging Class 11 / 12 chapter, joint/role, and high-yield NEET facts.
- **Light medical-poster default** (`#f7f5f0`) with dark toggle.

## Local Development
```bash
npm ci
npm run dev
npm test
npm run lint -- --quiet
npm run build
```

## Licence & Attribution
Derived from [`nqwrc/3d-anatomy`](https://github.com/nqwrc/3d-anatomy) (**CC BY-NC-SA 4.0**, non-commercial):
- **BodyParts3D** (CC BY-SA 2.1 Japan)
- **Z-Anatomy** (CC BY-SA 4.0)
- **Wikipedia** definitions (CC BY-SA 3.0 / GFDL)
- University of Dundee CAHID cranial nerves/foramina (CC BY 4.0), inner ear (CC BY-NC-SA 4.0), and lissiecowley kidney (CC BY-NC 4.0).

See `LICENSE`, `NOTICE`, and `public/models/License.txt`.
