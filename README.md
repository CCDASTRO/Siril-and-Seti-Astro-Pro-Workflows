# Workflow Library

## Overview

The **Workflow Library** is the companion workflow collection for **Siril & Seti Astro Suite Pro Processing Companion**.

This repository contains developed workflow files, documentation, and reference material for deep-sky astrophotography using **Seti Astro Suite Pro** and the **Siril Workflow Assistant**.

The workflows reflect the best practices of others and my 60+ years of practical astrophotography experience combined with modern AI-assisted image processing software techniques.

---

## Repository Contents

### Workflow Files

* **Master Workflows**
* **Target Workflows**

  * Galaxy
  * Emission Nebula
  * Reflection Nebula
  * Dark Nebula / IFN
  * Planetary Nebula
  * Globular Cluster
  * Comet
* **Acquisition Workflows**
* **Quality Profiles**

Compatible with:

* Seti Astro Suite Pro
* Siril Workflow Assistant

### Seti Astro Suite Pro workflows

The eight `*_Seti*.json` files use Seti Astro Suite Pro workflow schema version 2. They now follow the same processing stages as their Siril counterparts while using Seti-native command identifiers and presets.

Each workflow includes ordered linear preparation, selectable gradient correction, sharpening and denoising alternatives, star separation, independent starless and stars-only lanes, recombination, and export. In every section marked **CHOICE**, enable one tool and disable the other alternatives before processing.

The Seti files can be regenerated and checked with:

```powershell
node tools/build-seti-workflows.js
node tools/validate-seti-workflows.js
```

---

## Documentation

Included documentation consists of:

* Workflow Standard
* Workflow User Guide
* Workflow Reference Manual
* Companion documentation for *The Complete Siril & Seti Astro Suite Pro Processing Companion*

## Processing Philosophy

The workflow library is built around several core principles:

* Preserve astronomical signal before enhancing aesthetics.
* Use AI tools thoughtfully and conservatively.
* Favor scientifically accurate color whenever practical.
* Validate every major processing step.
* Maintain repeatable, documented workflows.

---

## Recommended Software

The workflows are designed to complement the capabilities of:

* Siril
* Seti Astro Suite Pro
* BlurXTerminator (RC-Astro)
* NoiseXTerminator (RC-Astro)
* StarXTerminator (RC-Astro)
* GraXpert
* SyQon tools
* VeraLux tools

---

## License

Copyright © Chuck Faranda. All rights reserved.

The workflows and documentation are provided for personal educational use. Redistribution, modification, or commercial use should be performed only with the author's permission.

---

## Author

**Chuck Faranda**

Founder, **CCDASTRO, Inc.**

Amateur astronomer and astrophotographer for more than six decades, developer of observatory automation systems, ASCOM drivers, and imaging workflows dedicated to helping astronomers produce scientifically sound and aesthetically pleasing deep-sky images.

---

## Feedback

Comments, suggestions, bug reports, and workflow improvements are always welcome. Community feedback helps improve future editions of both the workflow library and the companion book.

Clear skies!

