.DEFAULT_GOAL := help

.PHONY: help install lint run test widgetbook

help: ## Show available commands
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z0-9_-]+:.*## / {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST) | sort

install: ## Install Flutter packages
	flutter pub get

lint: ## Lint the Flutter app
	flutter analyze

run: ## Run the Flutter app
	flutter run

test: ## Run Flutter tests
	flutter test

widgetbook: ## Build and run Widgetbook in Chrome
	dart run build_runner build --delete-conflicting-outputs
	flutter run -d chrome -t lib/widgetbook.dart
