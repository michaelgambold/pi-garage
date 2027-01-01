.DEFAULT_GOAL := help

.PHONY: help clean gems-update icons install lint run test widgetbook

help: ## Show available commands
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z0-9_-]+:.*## / {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

clean: ## Clean build artifacts and reinstall packages
	flutter clean
	flutter pub get

gems-update: ## Update Fastlane gems for iOS and Android
	cd ios && bundle update
	cd android && bundle update

icons: ## Generate Android and iOS app icons
	dart run flutter_launcher_icons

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
