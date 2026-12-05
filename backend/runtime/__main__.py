"""Start the backend with: python -m backend.runtime"""

from ..http_server import serve


def main():
    serve()


if __name__ == "__main__":
    main()
