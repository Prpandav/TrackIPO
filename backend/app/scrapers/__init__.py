"""
Scraper registry — returns the correct scraper module per registrar
"""
from app.scrapers.kfintech import KFintechScraper
from app.scrapers.linkintime import LinkIntimeScraper
from app.scrapers.bigshare import BigshareScraper

_SCRAPERS = {
    "kfintech": KFintechScraper(),
    "linkintime": LinkIntimeScraper(),
    "bigshare": BigshareScraper(),
}


def get_scraper(registrar: str):
    """Return the scraper instance for the given registrar key."""
    scraper = _SCRAPERS.get(registrar.lower())
    if not scraper:
        raise ValueError(f"No scraper available for registrar: {registrar}")
    return scraper
