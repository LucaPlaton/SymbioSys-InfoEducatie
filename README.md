
---

# 🌿 SymbioSys: Bio-regenerative Life Support System (BLSS)
### Sistem Robotic Autonom pentru Economie Circulară și Sechestrarea Carbonului

![Category](https://img.shields.io/badge/InfoEduca%C8%9Bie-Sec%C8%9Biunea%20Robo%C8%9Bi-red)
![License](https://img.shields.io/badge/License-MIT-blue)
![Tech](https://img.shields.io/badge/Hardware-RPi%205%20%2B%20Arduino-green)

## 📋 viziune Generală
**SymbioSys** este un sistem robotic de tip circuit închis (Closed-Loop) conceput pentru a automatiza procesul de conversie a deșeurilor organice în resurse vitale. Robotul utilizează inteligența artificială și procese biologice controlate pentru a capta dioxidul de carbon și a produce hrană în medii urbane poluate.

---

## 🔄 Circuitul Biologic și Funcțional
Următoarea diagramă ilustrează modul în care materia și energia circulă prin sistem:

```mermaid
graph LR
    A[Deșeuri Organice] -->|Mărunțire| B(Shredder Motorizat)
    B --> C{Bio-Digestor}
    C -->|CO2 Controlat| D(Scrubber cu Alge)
    C -->|Lixiviat - Nutrienți| E(Sistem Hidroponic)
    D -->|O2 Pur| F[Aer Purificat]
    D -->|Biomasă Algală| E
    E -->|Producție| G[Hrană: Busuioc/Salată]
    
    style A fill:#f96,stroke:#333
    style D fill:#6f9,stroke:#333
    style G fill:#0f0,stroke:#333
```

---

## 🤖 Arhitectura Sistemului (Hardware & Software)
Proiectul utilizează o structură hibridă pentru a balansa puterea de calcul cu controlul în timp real:

```mermaid
graph TD
    subgraph Creier Central
    RPi[Raspberry Pi 5]
    end

    subgraph Procesare Avansată
    CV[OpenCV - Analiză Cromatică HSV]
    AI[Edge AI - Agent Diagnoză Groq]
    Web[Server Web - Dashboard Telemetrie]
    end

    subgraph Noduri de Execuție
    A1[Arduino Uno - Nod Senzori]
    A2[Arduino Uno - Nod Actuatori]
    end

    RPi <-->|Serial JSON| A1
    RPi <-->|Serial JSON| A2
    
    A1 -->|Date| MQ135[Senzor CO2]
    A1 -->|Date| DHT11[Senzor Climat]
    A2 -->|Control| Shredder[Motor Shredder 12V]
    A2 -->|Control| Pumps[Pompe Aer/Apă]
```

---

## ⚡ Power Management (Sursă Regenerabilă)
Respectând criteriile de eficiență energetică, SymbioSys este echipat cu un sistem hibrid de alimentare:

```mermaid
graph LR
    Solar[Panou Solar] --> Dioda{Diodă Schottky}
    Dioda --> Buck[Regulator Buck LM2596]
    Buck --> Batt[Acumulatori Li-ion 3S]
    Batt -->|12V| Motors[Motoare/Pompe]
    Batt -->|5V| Controllers[RPi / Arduino]
```

---

## 🛠 Specificații conform Grilei de Jurizare

### 1. Mecanică (20p)
- **Complexitate:** 4 Motoare/Actuatori (Shredder, Pompă Aer, Pompă Apă, Carusel Hidroponic).
- **Grade de libertate:** Mișcare rotativă 360° pentru modulul de tip "Rotary Garden".
- **Cominuție:** Reducerea deșeurilor la <5mm pentru creșterea suprafeței de contact cu 400%.

### 2. Electronică (20p)
- **Senzori:** Monitorizare MQ135 (gaze), DHT11 (microclimat), IR (activare automată shredder).
- **Arhitectură:** Sistem distribuit multi-agent (Rpi5 + 2x Arduino).
- **Protecție:** Izolare galvanică și protecție la curent invers pentru sistemul solar.

### 3. Software (20p)
- **Autonomie:** Robot complet autonom în gestionarea echilibrului simbiotic.
- **Client-Server:** Dashboard web în timp real pentru monitorizare remote.
- **Inovație Software:** Algoritm de detecție a clorozei prin Computer Vision (HSV space).

### 4. Design Industrial (15p)
- **Modularitate:** Structură modulară (Vault, Scrubber, Digester) gata pentru producția de serie.
- **Sustenabilitate:** Șasiu printat 3D din polimeri biodegradabili (PLA).

---

## 📁 Structura Repository-ului
- `/Arduino`: Firmware pentru nodurile de execuție.
- `/RaspberryPi`: Scripturi Python pentru Core, Vision și AI.
- `/WebDashboard`: Codul sursă pentru interfața web (HTML/CSS/JS).
- `/Hardware`: Scheme electrice EasyEDA și modele CAD (STL).
- `/Documentation`: Manual tehnic și studiu de eficiență (PDF).

---

## 👥 Echipa
- **Luca Platon** - Proiectare Mecanică & Mechatronică
- **Cătălin Iordache** - Biologie Aplicată & Documentație
- **Mentor:** Prof. Rădulescu Ramona
- **Instituții:** Colegiul Național „Mircea cel Bătrân”, Constanța Colegiul Național „Mihai Eminescu”, Constanța 

---
*Creat pentru concursul Național InfoEducație 2026.*

---
