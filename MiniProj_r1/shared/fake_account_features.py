import os
from functools import lru_cache
from typing import Dict, List

import numpy as np
import pandas as pd
from gender_guesser import detector as gender


NUMERIC_FEATURES: List[str] = [
    "statuses_count",
    "followers_count",
    "friends_count",
    "favourites_count",
    "listed_count",
]

FEATURE_COLUMNS: List[str] = NUMERIC_FEATURES + ["sex_code", "lang_code"]


@lru_cache()
def _gender_detector() -> gender.Detector:
    return gender.Detector(case_sensitive=False)


def _predict_sex(name_series: pd.Series) -> pd.Series:
    detector = _gender_detector()
    first_name = name_series.astype(str).str.split().str.get(0).fillna("")

    def safe_get(value: str) -> str:
        try:
            return detector.get_gender(value) if value and value != "nan" else "unknown"
        except Exception:
            return "unknown"

    sex = first_name.apply(safe_get)
    sex_dict = {"female": -2, "mostly_female": -1, "unknown": 0, "mostly_male": 1, "male": 2}
    return sex.map(sex_dict).fillna(0).astype(int)


def _lang_dictionary(langs: pd.Series) -> Dict[str, int]:
    lang_unique = list(np.unique(langs.astype(str).fillna("unknown")))
    return {name: i for i, name in enumerate(lang_unique)}


def extract_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Convert raw social profile dataframe into model-ready feature dataframe.
    """
    working = df.copy()

    if "lang" in working.columns:
        lang_dict = _lang_dictionary(working["lang"])
        working["lang_code"] = (
            working["lang"].astype(str).map(lambda value: lang_dict.get(value, 0)).fillna(0).astype(int)
        )
    else:
        working["lang_code"] = 0

    if "name" in working.columns:
        working["sex_code"] = _predict_sex(working["name"])
    else:
        working["sex_code"] = 0

    for col in NUMERIC_FEATURES:
        if col not in working.columns:
            working[col] = 0
        working[col] = pd.to_numeric(working[col], errors="coerce").fillna(0)

    return working[FEATURE_COLUMNS].copy()


def load_combined_dataset(base_path: str) -> pd.DataFrame:
    """
    Helper used by data extraction service to simulate a platform API by pulling
    from the legacy CSV files. Keeps the original data as the source of truth.
    """
    users_path = os.path.join(base_path, "data", "users.csv")
    fake_path = os.path.join(base_path, "data", "fusers.csv")
    genuine = pd.read_csv(users_path)
    fake = pd.read_csv(fake_path)
    return pd.concat([genuine.assign(is_fake=0), fake.assign(is_fake=1)], ignore_index=True)

