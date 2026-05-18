import os
try:
    import matplotlib.pyplot as plt
    import seaborn as sns
    import numpy as np
except ImportError:
    print("Erreur : Les bibliothèques ne sont pas installées.")
    exit(1)

# Créer le dossier pour les images s'il n'existe pas
output_dir = r"c:\bus\ai_graphs"
os.makedirs(output_dir, exist_ok=True)

print("Génération de la courbe EAR...")
# 1. Courbe EAR
temps_secondes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
valeur_ear = [0.35, 0.34, 0.32, 0.33, 0.18, 0.15, 0.15, 0.15, 0.34, 0.35, 0.36]
seuil_danger = [0.20] * len(temps_secondes)

plt.figure(figsize=(8, 5))
plt.plot(temps_secondes, valeur_ear, marker='o', color='orange', label='Valeur EAR mesurée')
plt.plot(temps_secondes, seuil_danger, linestyle='--', color='red', label='Seuil de Somnolence (0.2)')
plt.title("Évolution de la métrique EAR lors d'un épisode de somnolence")
plt.xlabel("Temps (secondes)")
plt.ylabel("Ratio d'Aspect Oculaire (EAR)")
plt.legend()
plt.grid(True, linestyle='--', alpha=0.6)
courbe_path = os.path.join(output_dir, 'courbe_ear_ia.png')
plt.savefig(courbe_path, dpi=300, bbox_inches='tight')
plt.close()

print("Génération de la matrice de confusion...")
# 2. Matrice de Confusion
matrice_resultats = np.array([[45, 5], 
                              [2, 48]])
labels = ['Somnolence', 'Éveillé']

plt.figure(figsize=(6, 5))
sns.heatmap(matrice_resultats, annot=True, fmt='d', cmap='Blues', 
            xticklabels=labels, yticklabels=labels, 
            cbar=True, annot_kws={"size": 14})
plt.title("Matrice de confusion - Détection de Somnolence")
plt.xlabel("Prédiction de l'IA")
plt.ylabel("Vérité terrain (Réalité)")
matrice_path = os.path.join(output_dir, 'matrice_confusion_ia.png')
plt.savefig(matrice_path, dpi=300, bbox_inches='tight')
plt.close()

print(f"\nSUCCESS ! Les images ont été générées dans le dossier : {output_dir}")
