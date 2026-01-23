import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const VerifyEmail = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');
    const [status, setStatus] = useState('verifying'); // verifying, success, error
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (!token) {
            setStatus('error');
            setMessage('No verification token provided.');
            return;
        }

        const verify = async () => {
            try {
                await axios.post(`${API}/auth/verify-email?token=${token}`);
                setStatus('success');
            } catch (error) {
                setStatus('error');
                setMessage(error.response?.data?.detail || 'Verification failed. The token may be invalid or expired.');
            }
        };

        verify();
    }, [token]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        {status === 'verifying' && <Loader2 className="h-12 w-12 text-blue-600 animate-spin" />}
                        {status === 'success' && <CheckCircle className="h-12 w-12 text-green-600" />}
                        {status === 'error' && <XCircle className="h-12 w-12 text-red-600" />}
                    </div>
                    <CardTitle className="text-2xl">
                        {status === 'verifying' && 'Verifying Email...'}
                        {status === 'success' && 'Email Verified!'}
                        {status === 'error' && 'Verification Failed'}
                    </CardTitle>
                    <CardDescription>
                        {status === 'verifying' && 'Please wait while we verify your email address.'}
                        {status === 'success' && 'Your account has been successfully verified. You can now log in.'}
                        {status === 'error' && message}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {status !== 'verifying' && (
                        <Button onClick={() => navigate('/login')} className="w-full">
                            Go to Login
                        </Button>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default VerifyEmail;
