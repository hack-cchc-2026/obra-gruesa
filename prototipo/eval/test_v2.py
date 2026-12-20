import csv
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def rows(path):
    with (ROOT / path).open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


class RiskCases(unittest.TestCase):
    def test_staircase_staffing(self):
        plan = rows("datos/plan_semanal_simulado.csv")
        task = next(row for row in plan if row["compromiso_id"] == "K01")
        program = rows("datos/programa_lookahead_simulado.csv")
        trade = next(row["especialidad"] for row in program
                     if row["partida_id"] == task["partida_id"])
        crew = {row["trabajador_id"]: row[task["fecha"]]
                for row in rows("datos/tarja_simulado.csv") if row["especialidad"] == trade}
        cases = {row["caso_id"]: row for row in rows("eval/v2_casos_riesgo.csv")}
        for case_id in ("C01", "C06", "C07", "C08"):
            with self.subTest(case=case_id):
                case = cases[case_id]
                self.assertEqual(case["compromiso_id"], task["compromiso_id"])
                change = case["cambio_respecto_del_escenario"]
                override = re.search(r"(T\d+(?: y T\d+)*) presentes?\b", change)
                present = set(override[1].split(" y ")) if override else set()
                available = sum(status == "P" or worker in present
                                for worker, status in crew.items())
                self.assertEqual(available < int(task["personas"]),
                                 case["categoria_esperada"] == "mano de obra")
