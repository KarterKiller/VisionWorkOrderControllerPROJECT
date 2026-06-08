# Vision Work Order AI — LWC + Google Vision + MuleSoft

![Salesforce](https://img.shields.io/badge/Salesforce-LWC_Mobile-00A1E0?style=flat&logo=salesforce)
![MuleSoft](https://img.shields.io/badge/MuleSoft-CloudHub-0066CC?style=flat)
![Google](https://img.shields.io/badge/Google-Vision_API-4285F4?style=flat&logo=google)
![Mobile](https://img.shields.io/badge/Form_Factor-Mobile_%2B_Desktop-success?style=flat)

---

🇫🇷 [Français](#français) · 🇬🇧 [English](#english)

---

## Français

### À propos

Composant Lightning Web Component **mobile-first** qui permet à un technicien terrain de photographier un équipement depuis **Salesforce Mobile** et de générer automatiquement une **Work Order pré-remplie** grâce à Google Cloud Vision AI, orchestré via MuleSoft CloudHub.

Zéro saisie manuelle. Le type d'équipement, le numéro de série et la marque sont extraits directement de la photo en moins de 3 secondes.

---

### Captures d'écran

**État initial — zone de capture animée (dark scanner UI)**

![Idle](assets/screenshot-1-idle.jpg)

**Analyse en cours — effet laser sweep sur l'image**

![Scanning](assets/screenshot-2-scanning.jpg)

**Résultat desktop — Work Order créée + barres de confiance**

![Result](assets/screenshot-3-result.jpg)

**Résultat mobile — boîtier fibre Huawei analysé sur Salesforce Mobile**

![Mobile](assets/screenshot-4-work-order-created.jpg)

---

### Cas d'usage concrets

Un technicien terrain ouvre Salesforce Mobile devant un équipement et prend une photo :

| Équipement | Ce que Google Vision détecte |
|---|---|
| Boîtier fibre (GPON) | Electronic device · marque Huawei · référence EchoLife |
| Armoire électrique | Circuit breaker · Distribution board · voltage |
| Antenne 4G/5G | Antenna · Network equipment · étiquettes |
| Extincteur | Fire extinguisher · numéro de série sur plaque |
| Compteur / plaque | TEXT\_DETECTION → numéro extrait automatiquement |

La Work Order est créée avec sujet, type et numéro de série — sans aucune frappe clavier.

---

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│  visionWorkOrder (LWC — Mobile + Desktop)                │
│                                                          │
│  État IDLE     → zone de capture animée                  │
│  État SCANNING → image + effet laser sweep               │
│  État RESULT   → Work Order + barres de confiance        │
└───────────────────────────┬─────────────────────────────┘
                             │ image base64
              ┌──────────────▼──────────────┐
              │  VisionWorkOrderController   │
              │  @AuraEnabled HTTP Callout   │
              └──────────────┬──────────────┘
                             │ POST /analyze-image
         ┌───────────────────▼───────────────────┐
         │  vision-work-order-api (CloudHub)      │
         │  ├─ LABEL_DETECTION (type équipement)  │
         │  └─ TEXT_DETECTION (numéro de série)   │
         └───────────────────┬───────────────────┘
                             │
                ┌────────────▼────────────┐
                │  Google Cloud Vision API │
                └────────────┬────────────┘
                             │ labels + texte
              ┌──────────────▼──────────────┐
              │  Work Order (SOQL insert)    │
              │  Subject + Description       │
              │  + AccountId automatique     │
              └─────────────────────────────┘
```

---

### Stack technique

| Couche | Technologie |
|---|---|
| Frontend | LWC · 3 états visuels (idle/scanning/result) · Mobile + Desktop |
| Intégration | MuleSoft Anypoint Studio · CloudHub · DataWeave |
| Vision IA | Google Cloud Vision API (LABEL\_DETECTION + TEXT\_DETECTION) |
| Backend | Apex with sharing · HTTP Callout · Work Order DML insert |
| Design | Dark scanner UI · CSS animations · CSS custom properties dynamiques |

---

### Structure des repos

Ce projet est réparti sur **3 repos GitHub** :

```
account360-agentforce/              ← Repo Salesforce (LWC + Apex)
  force-app/main/default/
    lwc/account360Ai/               ← Composant Account 360 AI
    lwc/visionWorkOrder/            ← Composant Vision Work Order (ce projet)
    classes/Account360Controller.cls
    classes/Account360ControllerTest.cls
    classes/Account360Context.cls
    classes/VisionWorkOrderController.cls

account-enrichment-api/             ← Repo MuleSoft 1 (enrichissement Account)
  └── Flow : API gouv.fr + NewsAPI → contexte Agentforce

vision-work-order-api/              ← Repo MuleSoft 2 (analyse image)
  └── Flow : POST image → Google Vision → workOrderSuggestion
```

---

### Installation

#### Prérequis
- Org Salesforce avec **Work Order activé** (Field Service ou FSL)
- Compte **Anypoint Platform** (MuleSoft CloudHub)
- Clé API **Google Cloud Vision** — gratuit, 1 000 appels/mois ([console.cloud.google.com](https://console.cloud.google.com))

#### 1 — Google Cloud Vision API

```
console.cloud.google.com
→ New Project : vision-salesforce
→ APIs & Services → Enable : Cloud Vision API
→ Credentials → Create API Key
  (restreindre à Cloud Vision API)
```

#### 2 — Déployer MuleSoft sur CloudHub

```bash
git clone https://github.com/KarterKiller/vision-work-order-api
# Ouvrir dans Anypoint Studio
```

Configurer `src/main/resources/properties.yaml` :

```yaml
http:
  port: "8081"
google:
  vision:
    key: "VOTRE_CLE_API_GOOGLE_VISION"
```

Déployer sur CloudHub : Runtime 4.x · Worker 0.1 vCore.

#### 3 — Remote Site Setting Salesforce

```
Setup → Remote Site Settings → New
  Remote Site Name : MuleSoft_Vision
  Remote Site URL  : https://<votre-app>.cloudhub.io
  Active           : ✅
```

#### 4 — Déployer le code Salesforce

Les deux composants (Account 360 AI et Vision Work Order) sont dans le **même projet SFDX** :

```bash
git clone https://github.com/KarterKiller/account360-agentforce
cd account360-agentforce
sf project deploy start -d force-app -o <votre_org_alias>
```

> ⚠️ Mettre à jour l'URL MuleSoft dans `VisionWorkOrderController.cls` avant de déployer.

#### 5 — Ajouter le composant sur la page Account

```
Account → Edit Page
  → Sélectionner le form factor : Phone
  → Glisser "Vision Work Order" dans le layout
  → Save → Activate → Assign as App Default
```

---

## English

### About

A **mobile-first** Lightning Web Component that lets a field technician photograph equipment from **Salesforce Mobile** and automatically generate a **pre-filled Work Order** using Google Cloud Vision AI, orchestrated through MuleSoft CloudHub.

Zero manual input. Equipment type, serial number, and brand are extracted directly from the photo in under 3 seconds.

---

### Screenshots

**Idle state — animated capture zone (dark scanner UI)**

![Idle](assets/screenshot-1-idle.jpg)

**Scanning — laser sweep effect on the image**

![Scanning](assets/screenshot-2-scanning.jpg)

**Desktop result — Work Order created + confidence bars**

![Result](assets/screenshot-3-result.jpg)

**Mobile result — Huawei fiber box analyzed on Salesforce Mobile**

![Mobile](assets/screenshot-4-work-order-created.jpg)

---

### Real-world use cases

A field technician opens Salesforce Mobile in front of equipment and takes a photo:

| Equipment | What Google Vision detects |
|---|---|
| Fiber optic box (GPON) | Electronic device · Huawei brand · EchoLife reference |
| Electrical cabinet | Circuit breaker · Distribution board · voltage |
| 4G/5G antenna | Antenna · Network equipment · labels |
| Fire extinguisher | Fire extinguisher · serial number from plate |
| Meter / license plate | TEXT\_DETECTION → number extracted automatically |

Work Order created with subject, type and serial number — no keyboard input.

---

### Architecture

Same as French section above.

---

### Technical Stack

| Layer | Technology |
|---|---|
| Frontend | LWC · 3 visual states (idle/scanning/result) · Mobile + Desktop |
| Integration | MuleSoft Anypoint Studio · CloudHub · DataWeave |
| Vision AI | Google Cloud Vision API (LABEL\_DETECTION + TEXT\_DETECTION) |
| Backend | Apex with sharing · HTTP Callout · Work Order DML insert |
| Design | Dark scanner UI · CSS animations · Dynamic CSS custom properties |

---

### Repository Structure

This project spans **3 GitHub repositories**:

```
account360-agentforce/              ← Salesforce repo (LWC + Apex)
  force-app/main/default/
    lwc/account360Ai/               ← Account 360 AI component
    lwc/visionWorkOrder/            ← Vision Work Order (this project)
    classes/Account360Controller.cls
    classes/Account360ControllerTest.cls
    classes/Account360Context.cls
    classes/VisionWorkOrderController.cls

account-enrichment-api/             ← MuleSoft repo 1 (Account enrichment)
  └── Flow: API gouv.fr + NewsAPI → Agentforce context

vision-work-order-api/              ← MuleSoft repo 2 (image analysis)
  └── Flow: POST image → Google Vision → workOrderSuggestion
```

---

### Installation

#### Prerequisites
- Salesforce org with **Work Order enabled** (Field Service or FSL)
- **Anypoint Platform** account (MuleSoft CloudHub)
- **Google Cloud Vision** API key — free, 1,000 calls/month ([console.cloud.google.com](https://console.cloud.google.com))

#### 1 — Google Cloud Vision API

```
console.cloud.google.com
→ New Project: vision-salesforce
→ APIs & Services → Enable: Cloud Vision API
→ Credentials → Create API Key
  (restrict to Cloud Vision API)
```

#### 2 — Deploy MuleSoft to CloudHub

```bash
git clone https://github.com/KarterKiller/vision-work-order-api
# Open in Anypoint Studio
```

Configure `src/main/resources/properties.yaml`:

```yaml
http:
  port: "8081"
google:
  vision:
    key: "YOUR_GOOGLE_VISION_API_KEY"
```

Deploy to CloudHub: Runtime 4.x · Worker 0.1 vCore.

#### 3 — Salesforce Remote Site Setting

```
Setup → Remote Site Settings → New
  Remote Site Name: MuleSoft_Vision
  Remote Site URL:  https://<your-app>.cloudhub.io
  Active:           ✅
```

#### 4 — Deploy Salesforce code

Both components (Account 360 AI and Vision Work Order) are in the **same SFDX project**:

```bash
git clone https://github.com/KarterKiller/account360-agentforce
cd account360-agentforce
sf project deploy start -d force-app -o <your_org_alias>
```

> ⚠️ Update the MuleSoft URL in `VisionWorkOrderController.cls` before deploying.

#### 5 — Add the component to Account page

```
Account → Edit Page
  → Select form factor: Phone
  → Drag "Vision Work Order" into the layout
  → Save → Activate → Assign as App Default
```

---

### Author

**Karim** — Salesforce Developer & Integration Specialist  
PD1 · Agentforce Specialist · MuleSoft  
[GitHub](https://github.com/KarterKiller) · 

---

> Built as a portfolio piece demonstrating Salesforce LWC mobile, MuleSoft orchestration, and Google Vision AI.
> Real-world use case from telecom/energy field operations — technicians creating Work Orders from equipment photos with zero manual input.