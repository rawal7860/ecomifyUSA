import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { SEO } from "@/components/SEO";
import { GOOGLE } from "@/lib/reviews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { authService, safeNext } from "@/services/authService";
import { CheckCircle2, Building2, Star } from "lucide-react";

export default function SignupPage() {
    const router = useRouter();
    const next = safeNext(router.query.next);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        if (password !== confirmPassword) {
            setError("Passwords do not match");
            setLoading(false);
            return;
        }

        try {
            const result = await authService.signUp(email.trim(), password, fullName.trim(), next);
            if (result.error) {
                setError("This email already has an account. Please sign in instead.");
            } else if (result.data?.session) {
                await router.push(next);
            } else {
                setSuccess(true);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "We could not create your account. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <SEO
                title="Sign Up - ecomifyUSA"
                description="Create your ecomifyUSA account to start your US business formation journey."
            />

            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4">
                <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
                    {/* Trust Sidebar */}
                    <div className="hidden lg:block space-y-8">
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <Building2 className="w-12 h-12 text-blue-600" />
                                <h1 className="text-4xl font-bold text-slate-900">ecomifyUSA</h1>
                            </div>
                            <p className="text-xl text-slate-600">Your trusted partner in business formation</p>
                        </div>

                        <Card className="border-blue-200 bg-white/80 backdrop-blur">
                            <CardContent className="pt-6 space-y-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex -space-x-2">
                                        {[1, 2, 3, 4, 5].map((i) => (
                                            <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                                        ))}
                                    </div>
                                    <span className="text-sm font-semibold text-slate-700">{GOOGLE.rating.toFixed(1)} on Google, {GOOGLE.count} reviews</span>
                                </div>

                                <div className="space-y-3">
                                    <p className="text-2xl font-bold text-slate-900">Join 500+ entrepreneurs</p>
                                    <p className="text-slate-600">who trust SalesTaxUS LLC and ecomifyUSA</p>
                                </div>

                                <div className="space-y-2 pt-4">
                                    {[
                                        "Fast LLC formation in all 50 states",
                                        "Expert guidance every step of the way",
                                        "Transparent pricing, no hidden fees",
                                        "Dedicated support team"
                                    ].map((benefit, i) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                                            <span className="text-sm text-slate-700">{benefit}</span>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sign Up Form */}
                    <Card className="border-slate-200 shadow-xl">
                        <CardHeader className="space-y-2">
                            <CardTitle className="text-2xl font-bold text-slate-900">Create Your Account</CardTitle>
                            <CardDescription className="text-slate-600">
                                One account for orders, documents and renewals
                            </CardDescription>
                        </CardHeader>

                        <form onSubmit={handleSubmit}>
                            <CardContent className="space-y-4">
                                {error && (
                                    <Alert variant="destructive">
                                        <AlertDescription>{error}</AlertDescription>
                                    </Alert>
                                )}

                                {success && (
                                    <Alert className="border-green-200 bg-green-50">
                                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                                        <AlertDescription className="text-green-800">
                                            Almost done. We sent a link to {email}. Open it to confirm your email and enter your portal.
                                        </AlertDescription>
                                    </Alert>
                                )}

                                <div className="space-y-2">
                                    <Label htmlFor="fullName">Full Name</Label>
                                    <Input
                                        id="fullName"
                                        type="text"
                                        placeholder="John Doe"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password">Password (at least 8 characters)</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        disabled={loading}
                                        minLength={8}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                                    <Input
                                        id="confirmPassword"
                                        type="password"
                                        placeholder="••••••••"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                        disabled={loading}
                                        minLength={8}
                                    />
                                </div>
                            </CardContent>

                            <CardFooter className="flex flex-col gap-4">
                                <Button
                                    type="submit"
                                    className="w-full bg-blue-600 hover:bg-blue-700"
                                    disabled={loading || success}
                                >
                                    {loading ? "Creating Account..." : "Create Account"}
                                </Button>

                                <p className="text-sm text-center text-slate-600">
                                    Already have an account?{" "}
                                    <Link href={{ pathname: "/login", query: router.query.next ? { next } : {} }} className="text-blue-600 hover:text-blue-700 font-semibold">
                                        Sign In
                                    </Link>
                                </p>
                            </CardFooter>
                        </form>
                    </Card>

                    {/* Mobile Trust Badge */}
                    <div className="lg:hidden">
                        <Card className="border-blue-200 bg-white/80 backdrop-blur">
                            <CardContent className="pt-6 text-center space-y-3">
                                <div className="flex justify-center gap-1">
                                    {[1, 2, 3, 4, 5].map((i) => (
                                        <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                                    ))}
                                </div>
                                <p className="font-semibold text-slate-900">Trusted by 500+ entrepreneurs</p>
                                <p className="text-sm text-slate-600">{GOOGLE.rating.toFixed(1)} on Google, {GOOGLE.count} reviews</p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}