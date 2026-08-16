<?php

$error = $_GET['error'] ?? '';
$success = $_GET['success'] ?? '';

?>

<!DOCTYPE html>
<html lang="en">

<head>

    <meta charset="UTF-8">

    <meta
        name="viewport"
        content="width=device-width, initial-scale=1.0"
    >

    <title>Login - CineSync</title>

    <link
        rel="stylesheet"
        href="frontend/css/auth.css"
    >

</head>

<body>

<div class="auth-container">

    <div class="auth-card">

        <a href="index.php" class="auth-logo">
            Cine<span>Sync</span>
        </a>

        <h1>Welcome back</h1>

        <p class="auth-subtitle">
            Sign in to continue your watch party.
        </p>


        <?php if ($error): ?>

            <div class="error-message">
                <?= htmlspecialchars($error) ?>
            </div>

        <?php endif; ?>


        <?php if ($success): ?>

            <div class="success-message">
                <?= htmlspecialchars($success) ?>
            </div>

        <?php endif; ?>


        <form
            action="backend/auth/login.php"
            method="POST"
        >

            <div class="form-group">

                <label for="email">
                    Email
                </label>

                <input
                    type="email"
                    id="email"
                    name="email"
                    required
                >

            </div>


            <div class="form-group">

                <label for="password">
                    Password
                </label>

                <input
                    type="password"
                    id="password"
                    name="password"
                    required
                >

            </div>


            <button
                type="submit"
                class="auth-button"
            >
                Login
            </button>

        </form>


        <p class="auth-footer">

            Don't have an account?

            <a href="register.php">
                Create one
            </a>

        </p>

    </div>

</div>

</body>

</html>