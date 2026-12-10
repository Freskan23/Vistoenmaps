import json
from pathlib import Path
import unittest

DATA = Path(__file__).parents[1] / "client" / "src" / "data" / "negocios.json"
SLUG = "chema-hair-chamberi-madrid"
COPY = ("Soy Chema y tengo una peluquería de barros en Chamberí, Madrid. "
        "Trabajo el color con barros y plantas, sin amoniaco ni PPD, y preparo cada mezcla para tu tono. "
        "Si vienes con tinte químico, te hago una transición a tu medida. "
        "También hago efectos de luz y corte. Barro desde 90 €. "
        "Me encuentras en Andrés Mellado 70, de lunes a viernes de 10:00 a 20:00 y los sábados de 10:00 a 17:00. "
        "Pide cita por WhatsApp o en chemahair.com.")

META = "Chema Hair, peluquería de barros en Chamberí, Madrid. Color con plantas sin amoniaco ni PPD, efectos de luz y corte. Barro desde 90 €. Pide cita."

HORARIO = "Lunes a viernes de 10:00 a 20:00; sábados de 10:00 a 17:00"

class ChemaHairCopyTest(unittest.TestCase):
    def test_description_is_the_approved_first_person_copy(self):
        data = json.loads(DATA.read_text(encoding="utf-8"))
        matches = [n for n in data if n.get("slug") == SLUG]
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0]["descripcion"], COPY)

    def test_meta_description_does_not_claim_future_opening(self):
        data = json.loads(DATA.read_text(encoding="utf-8"))
        ficha = next(n for n in data if n.get("slug") == SLUG)
        self.assertEqual(ficha["meta_descripcion"], META)
        self.assertLessEqual(len(ficha["meta_descripcion"]), 160)

    def test_opening_hours_replace_the_provisional_notice(self):
        data = json.loads(DATA.read_text(encoding="utf-8"))
        ficha = next(n for n in data if n.get("slug") == SLUG)
        self.assertEqual(ficha["horario"], HORARIO)

    def test_browser_category_shard_matches_the_source_record(self):
        shard = DATA.parents[2] / "public" / "datos" / "peluquerias-estetica.json"
        rendered = [n for n in json.loads(shard.read_text(encoding="utf-8")) if n.get("slug") == SLUG]
        source = [n for n in json.loads(DATA.read_text(encoding="utf-8")) if n.get("slug") == SLUG]
        self.assertEqual(len(rendered), 1)
        self.assertEqual(rendered[0], source[0], "La ficha tras cargar JavaScript debe coincidir con el HTML prerenderizado")

if __name__ == "__main__": unittest.main()
